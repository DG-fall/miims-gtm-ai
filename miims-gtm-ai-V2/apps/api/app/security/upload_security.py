import unicodedata
from pathlib import Path, PureWindowsPath
from uuid import UUID

from app.common.errors import DomainError


class InvalidUpload(DomainError):
    code = "INVALID_UPLOAD"


class UnsupportedUpload(DomainError):
    code = "UNSUPPORTED_UPLOAD_TYPE"
    status_code = 415


class UploadTooLarge(DomainError):
    code = "UPLOAD_TOO_LARGE"
    status_code = 413


class DocumentQuotaExceeded(DomainError):
    code = "DOCUMENT_QUOTA_EXCEEDED"
    status_code = 409


class UploadStorageUnavailable(DomainError):
    code = "UPLOAD_STORAGE_UNAVAILABLE"
    status_code = 503


def validate_filename(filename: str | None) -> str:
    if (
        not filename
        or not filename.strip()
        or len(filename) > 500
        or filename != filename.strip()
        or filename.endswith(".")
        or any(c in filename for c in '/\\:<>"|?*')
        or any(unicodedata.category(c).startswith("C") for c in filename)
        or PureWindowsPath(filename).is_reserved()
        or filename in {".", ".."}
    ):
        raise InvalidUpload("Nom de fichier invalide.")
    return filename


def upload_directory(storage_path: str, project_id: UUID) -> Path:
    if not storage_path.strip():
        raise UploadStorageUnavailable("Le stockage local n'est pas configuré.")
    root = Path(storage_path).resolve()
    directory = root
    for component in ("uploads", str(project_id)):
        directory = directory / component
        if directory.is_symlink() or not directory.resolve().is_relative_to(root):
            raise UploadStorageUnavailable("Chemin de stockage non autorisé.")
    directory.mkdir(parents=True, exist_ok=True)
    return directory
