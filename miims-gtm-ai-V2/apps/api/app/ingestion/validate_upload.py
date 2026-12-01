import codecs
from pathlib import Path, PurePosixPath, PureWindowsPath
from xml.etree import ElementTree
from zipfile import BadZipFile, ZIP_DEFLATED, ZIP_STORED, ZipFile
from zlib import error as ZlibError

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.security.upload_security import InvalidUpload, UnsupportedUpload, validate_filename

MIME_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain",
}
OFFICE_PARTS = {
    ".docx": (
        "word/document.xml",
        "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}document",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
    ),
    ".pptx": (
        "ppt/presentation.xml",
        "{http://schemas.openxmlformats.org/presentationml/2006/main}presentation",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
    ),
}
CHUNK_SIZE = 64 * 1024


def validate_upload_metadata(filename: str | None, content_type: str | None) -> tuple[str, str]:
    filename = validate_filename(filename)
    extension = Path(filename).suffix.lower()
    mime_type = MIME_TYPES.get(extension)
    supplied_mime = (content_type or "").split(";", 1)[0].strip().lower()
    if mime_type is None or supplied_mime not in {"", "application/octet-stream", mime_type}:
        raise UnsupportedUpload("Formats autorisés : PDF, DOCX, PPTX et TXT.")
    return extension, mime_type


def _validate_text(path: Path) -> None:
    decoder = codecs.getincrementaldecoder("utf-8-sig")()
    with path.open("rb") as source:
        while chunk := source.read(CHUNK_SIZE):
            text = decoder.decode(chunk)
            if any(ord(c) < 32 and c not in "\t\n\r\f" for c in text) or "\x7f" in text:
                raise InvalidUpload("Le fichier TXT contient des données binaires.")
        decoder.decode(b"", final=True)


def _xml(data: bytes) -> ElementTree.Element:
    normalized = data.replace(b"\x00", b"").upper()
    if b"<!DOCTYPE" in normalized or b"<!ENTITY" in normalized:
        raise InvalidUpload("Déclarations XML non autorisées.")
    return ElementTree.fromstring(data)


def _validate_office(path: Path, extension: str, max_bytes: int) -> None:
    main_part, root_tag, main_type = OFFICE_PARTS[extension]
    with ZipFile(path) as archive:
        entries = archive.infolist()
        names = [entry.filename for entry in entries]
        if (
            len(entries) > 4096
            or len(names) != len(set(names))
            or sum(entry.file_size for entry in entries) > max_bytes
            or not {"[Content_Types].xml", "_rels/.rels", main_part}.issubset(names)
        ):
            raise InvalidUpload("Archive Office invalide ou trop volumineuse après décompression.")
        for entry in entries:
            name = entry.filename
            if (
                PurePosixPath(name).is_absolute()
                or PureWindowsPath(name).drive
                or ".." in PurePosixPath(name).parts
                or "\\" in name
                or ":" in name
                or entry.flag_bits & 1
                or entry.compress_type not in {ZIP_STORED, ZIP_DEFLATED}
                or (entry.external_attr >> 16) & 0o170000 == 0o120000
                or name.lower().endswith("vbaproject.bin")
            ):
                raise InvalidUpload("Archive Office non autorisée.")
            with archive.open(entry) as source:
                while source.read(CHUNK_SIZE):
                    pass
        content_types = _xml(archive.read("[Content_Types].xml"))
        if not any(
            part.get("PartName") == f"/{main_part}" and part.get("ContentType") == main_type
            for part in content_types
        ) or _xml(archive.read(main_part)).tag != root_tag:
            raise InvalidUpload("Le contenu Office ne correspond pas à l'extension.")


def validate_upload_content(path: Path, extension: str, max_bytes: int) -> None:
    try:
        if extension == ".txt":
            _validate_text(path)
        elif extension == ".pdf":
            with path.open("rb") as source:
                if source.read(5) != b"%PDF-":
                    raise InvalidUpload("Signature PDF invalide.")
                source.seek(0)
                reader = PdfReader(source)
                if reader.is_encrypted or "/Pages" not in reader.trailer["/Root"]:
                    raise InvalidUpload("PDF chiffré ou invalide.")
        else:
            _validate_office(path, extension, max_bytes)
    except (
        UnicodeError, BadZipFile, ElementTree.ParseError, PdfReadError,
        EOFError, KeyError, ValueError, NotImplementedError, ZlibError,
    ) as exc:
        raise InvalidUpload("Le contenu du fichier est invalide.") from exc
