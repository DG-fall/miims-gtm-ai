"""Ingestion: normalize_text.py.

Nettoie et normalise le texte extrait avant segmentation :
- suppression des caractères de contrôle
- normalisation des espaces et retours à la ligne
- suppression des lignes vides multiples
"""
from __future__ import annotations

import re
import unicodedata

# Caractères de contrôle à supprimer (sauf \t \n \r)
_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
# Espaces multiples (hors retours à la ligne)
_MULTI_SPACES = re.compile(r"[ \t]+")
# Plus de 2 retours à la ligne consécutifs
_MULTI_NEWLINES = re.compile(r"\n{3,}")


def normalize_text(text: str) -> str:
    """Normalise un texte brut pour le traitement."""
    if not text:
        return ""
    # Normalisation Unicode (NFC)
    text = unicodedata.normalize("NFC", text)
    # Suppression des caractères de contrôle
    text = _CONTROL_CHARS.sub("", text)
    # Normalisation des espaces
    text = _MULTI_SPACES.sub(" ", text)
    # Normalisation des retours à la ligne
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = _MULTI_NEWLINES.sub("\n\n", text)
    # Suppression des espaces en début/fin de ligne
    lines = [line.strip() for line in text.split("\n")]
    text = "\n".join(lines)
    return text.strip()


def count_tokens(text: str) -> int:
    """Estimation simple du nombre de tokens (~4 caractères par token)."""
    if not text:
        return 0
    return max(1, len(text) // 4)
