"""Ingestion: chunk_document.py.

Découpe les sections en chunks de taille fixe avec chevauchement (overlap)
pour préserver le contexte entre chunks.
"""
from __future__ import annotations

from dataclasses import dataclass

# Taille cible d'un chunk en caractères
DEFAULT_CHUNK_SIZE = 1500
# Chevauchement entre chunks consécutifs
DEFAULT_CHUNK_OVERLAP = 200


@dataclass
class TextChunk:
    """Un chunk de texte extrait d'une section."""
    content: str
    page_number: int | None
    section: str | None
    chunk_index: int


def _split_long_section(
    text: str,
    chunk_size: int,
    overlap: int,
    page_number: int | None,
    section: str | None,
    start_index: int = 0,
) -> list[TextChunk]:
    """Découpe un texte long en chunks avec chevauchement."""
    chunks: list[TextChunk] = []
    if not text:
        return chunks

    step = max(chunk_size - overlap, 1)
    pos = 0
    idx = start_index

    while pos < len(text):
        end = min(pos + chunk_size, len(text))
        # On essaie de couper à un saut de ligne pour ne pas casser une phrase
        if end < len(text):
            last_newline = text.rfind("\n", pos + chunk_size // 2, end)
            if last_newline > pos:
                end = last_newline + 1
        chunk_text = text[pos:end].strip()
        if chunk_text:
            chunks.append(TextChunk(
                content=chunk_text,
                page_number=page_number,
                section=section,
                chunk_index=idx,
            ))
            idx += 1
        if end >= len(text):
            break
        pos = end - overlap if end - overlap > pos else end

    return chunks


def chunk_sections(
    sections: list,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[TextChunk]:
    """Découpe une liste de sections en chunks.

    Chaque section est découpée indépendamment. Si une section est plus
    courte que chunk_size, elle devient un seul chunk.
    """
    all_chunks: list[TextChunk] = []
    global_index = 0

    for section in sections:
        text = section.content
        if not text or not text.strip():
            continue
        if len(text) <= chunk_size:
            all_chunks.append(TextChunk(
                content=text.strip(),
                page_number=section.page_number,
                section=section.heading,
                chunk_index=global_index,
            ))
            global_index += 1
        else:
            sub_chunks = _split_long_section(
                text,
                chunk_size=chunk_size,
                overlap=overlap,
                page_number=section.page_number,
                section=section.heading,
                start_index=global_index,
            )
            all_chunks.extend(sub_chunks)
            global_index += len(sub_chunks)

    return all_chunks
