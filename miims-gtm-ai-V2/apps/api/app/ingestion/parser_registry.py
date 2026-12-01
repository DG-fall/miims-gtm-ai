"""Ingestion: parser_registry.py.

Extrait le texte brut depuis les fichiers supportés (PDF, DOCX, PPTX, TXT).
Chaque parser retourne une liste de pages, chaque page contenant son numéro
et son texte. Pour les formats sans notion de page (TXT), une seule page
est retournée.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader

logger = logging.getLogger(__name__)


@dataclass
class ParsedPage:
    """Une page extraite d'un document."""
    page_number: int
    text: str


@dataclass
class ParsedDocument:
    """Document parsé : liste de pages."""
    pages: list[ParsedPage]

    @property
    def full_text(self) -> str:
        return "\n".join(page.text for page in self.pages if page.text.strip())

    @property
    def page_count(self) -> int:
        return len(self.pages)


def parse_pdf(path: Path) -> ParsedDocument:
    """Extrait le texte d'un PDF page par page."""
    reader = PdfReader(str(path))
    pages: list[ParsedPage] = []
    for idx, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception as exc:  # noqa: BLE001
            logger.warning("Échec extraction page %s de %s: %s", idx, path.name, exc)
            text = ""
        pages.append(ParsedPage(page_number=idx, text=text))
    return ParsedDocument(pages=pages)


def parse_docx(path: Path) -> ParsedDocument:
    """Extrait le texte d'un DOCX paragraphe par paragraphe.

    Les DOCX n'ont pas de notion fiable de pagination, on retourne donc
    une seule page contenant tout le texte.
    """
    import docx

    document = docx.Document(str(path))
    lines: list[str] = []
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if text:
            lines.append(text)
    # Inclure le texte des tableaux
    for table in document.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                lines.append(" | ".join(cells))
    return ParsedDocument(pages=[ParsedPage(page_number=1, text="\n".join(lines))])


def parse_pptx(path: Path) -> ParsedDocument:
    """Extrait le texte d'un PPTX diapositive par diapositive."""
    from pptx import Presentation

    presentation = Presentation(str(path))
    pages: list[ParsedPage] = []
    for idx, slide in enumerate(presentation.slides, start=1):
        lines: list[str] = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                lines.append(shape.text.strip())
        pages.append(ParsedPage(page_number=idx, text="\n".join(lines)))
    return ParsedDocument(pages=pages)


def parse_txt(path: Path) -> ParsedDocument:
    """Extrait le texte d'un fichier TXT."""
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    return ParsedDocument(pages=[ParsedPage(page_number=1, text=text)])


_PARSERS = {
    ".pdf": parse_pdf,
    ".docx": parse_docx,
    ".pptx": parse_pptx,
    ".txt": parse_txt,
}


def get_parser(extension: str):
    """Retourne le parser pour l'extension donnée (avec le point)."""
    parser = _PARSERS.get(extension.lower())
    if parser is None:
        raise ValueError(f"Format non supporté : {extension}")
    return parser


def parse_document(path: Path, extension: str) -> ParsedDocument:
    """Parse un document et retourne son contenu structuré."""
    parser = get_parser(extension)
    return parser(path)
