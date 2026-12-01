"""Evidence / Source-to-Claim: find_evidence.py.

Recherche les chunks de documents qui servent de preuve pour chaque claim.
Utilise un matching lexical simple (chevauchement de tokens) en attendant
l'implémentation de la recherche vectorielle (pgvector).
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.document_chunk import DocumentChunk


@dataclass
class EvidenceMatch:
    """Un chunk trouvé comme preuve pour un claim."""
    chunk_id: UUID
    document_id: UUID
    page_number: int | None
    section: str | None
    excerpt: str
    score: float
    relation: str  # "supports" | "related"


_TOKEN_RE = re.compile(r"[a-zA-ZÀ-ÿ0-9]{3,}")


def _tokenize(text: str) -> set[str]:
    return {t.lower() for t in _TOKEN_RE.findall(text)}


def _jaccard_similarity(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    inter = len(a & b)
    union = len(a | b)
    return inter / union if union else 0.0


def _excerpt_from_chunk(content: str, claim_tokens: set[str], max_chars: int = 300) -> str:
    """Extrait la phrase du chunk qui chevauche le plus le claim."""
    sentences = re.split(r"(?<=[.!?])\s+", content)
    best = ""
    best_score = -1.0
    for sentence in sentences:
        if not sentence.strip():
            continue
        score = _jaccard_similarity(_tokenize(sentence), claim_tokens)
        if score > best_score:
            best_score = score
            best = sentence
    excerpt = best or content
    if len(excerpt) > max_chars:
        excerpt = excerpt[:max_chars].rsplit(" ", 1)[0] + "…"
    return excerpt


async def find_evidence_for_claim(
    claim_text: str,
    project_id: UUID,
    session: AsyncSession,
    min_score: float = 0.15,
    max_evidence: int = 3,
) -> list[EvidenceMatch]:
    """Trouve les chunks de preuve les plus pertinents pour un claim."""
    claim_tokens = _tokenize(claim_text)
    if not claim_tokens:
        return []

    result = await session.execute(
        select(DocumentChunk).where(DocumentChunk.project_id == project_id)
    )
    chunks = list(result.scalars().all())
    if not chunks:
        return []

    scored: list[tuple[float, DocumentChunk]] = []
    for chunk in chunks:
        chunk_tokens = _tokenize(chunk.content)
        score = _jaccard_similarity(claim_tokens, chunk_tokens)
        if score >= min_score:
            scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    matches: list[EvidenceMatch] = []
    for score, chunk in scored[:max_evidence]:
        excerpt = _excerpt_from_chunk(chunk.content, claim_tokens)
        relation = "supports" if score >= 0.3 else "related"
        matches.append(EvidenceMatch(
            chunk_id=chunk.id,
            document_id=chunk.document_id,
            page_number=chunk.page_number,
            section=chunk.section,
            excerpt=excerpt,
            score=score,
            relation=relation,
        ))
    return matches
