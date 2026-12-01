"""Ingestion: segment_document.py.

Segmente le texte normalisé en sections logiques.
Détecte les titres (lignes courtes, en majuscules, ou avec numérotation)
et regroupe les paragraphes sous chaque section.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

# Motif de titre : ligne courte (<= 80 caractères) qui commence par
# une numérotation (1., 1.1, I., A.) OU est en majuscules OU finit par ":"
_HEADING_PATTERN = re.compile(
    r"^(?:"
    r"\d+(?:\.\d+)*[\.\)]\s+"  # 1. 1.1 2.3.1
    r"|[IVX]+[\.\)]\s+"  # I. II. III.
    r"|[A-Z][\.\)]\s+"  # A. B.
    r")"
)


@dataclass
class TextSection:
    """Une section de texte avec un titre optionnel."""
    heading: str | None
    content: str
    page_number: int | None


def _is_heading(line: str) -> bool:
    """Détermine si une ligne est un titre."""
    if not line:
        return False
    stripped = line.strip()
    if len(stripped) > 80:
        return False
    # Numérotation
    if _HEADING_PATTERN.match(stripped):
        return True
    # Tout en majuscules (au moins 3 caractères alpha)
    alpha_chars = [c for c in stripped if c.isalpha()]
    if len(alpha_chars) >= 3 and all(c.isupper() for c in alpha_chars):
        return True
    # Se termine par ":" et est court
    if stripped.endswith(":") and len(stripped) <= 60:
        return True
    return False


def segment_text(text: str, page_number: int | None = None) -> list[TextSection]:
    """Segmente un texte en sections basées sur les titres détectés."""
    lines = text.split("\n")
    sections: list[TextSection] = []
    current_heading: str | None = None
    current_lines: list[str] = []

    def flush():
        if current_lines:
            content = "\n".join(current_lines).strip()
            if content:
                sections.append(TextSection(
                    heading=current_heading,
                    content=content,
                    page_number=page_number,
                ))
            current_lines.clear()

    for line in lines:
        if _is_heading(line):
            flush()
            current_heading = line.strip()
        else:
            current_lines.append(line)

    flush()
    # Si aucune section n'a été créée (pas de titre), on crée une section sans titre
    if not sections:
        content = text.strip()
        if content:
            sections.append(TextSection(heading=None, content=content, page_number=page_number))
    return sections
