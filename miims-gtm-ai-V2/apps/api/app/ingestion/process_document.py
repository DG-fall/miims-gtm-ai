"""Ingestion: process_document.py.

Pipeline complet de traitement d'un document :
  Upload → Parser → Normalisation → Segmentation → Chunks → Knowledge Items → Analyse IA → Statut done
"""
from __future__ import annotations

import logging
from pathlib import Path
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gateway import AIGateway
from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest, ChatMessage
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.document import Document
from app.db.models.document_chunk import DocumentChunk
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.ingestion.chunk_document import chunk_sections
from app.ingestion.normalize_text import count_tokens, normalize_text
from app.ingestion.parser_registry import parse_document
from app.ingestion.segment_document import segment_text

logger = logging.getLogger(__name__)

EXTENSIONS = {".pdf", ".docx", ".pptx", ".txt"}

_KNOWLEDGE_JSON_SCHEMA: dict[str, object] = {
    "type": "json_schema",
    "json_schema": {
        "name": "knowledge_extraction",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "items": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "item_type": {
                                "type": "string",
                                "description": "Catégorie: FEATURE, BENEFIT, PROOF, CONSTRAINT, MARKET, PRICE, TEXT.",
                            },
                            "content": {"type": "string", "description": "Contenu extrait du chunk."},
                            "confidence": {
                                "type": "number",
                                "description": "Score de confiance entre 0 et 1.",
                                "minimum": 0,
                                "maximum": 1,
                            },
                        },
                        "required": ["item_type", "content"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["items"],
            "additionalProperties": False,
        },
    },
}


async def process_document(
    document: Document,
    session: AsyncSession,
    model: str | None = None,
    chunk_size: int = 1500,
    overlap: int = 200,
) -> None:
    """Traite un document uploadé : extraction, chunking, knowledge items.

    Met à jour le statut du document : 'processing' → 'done' (ou 'error').
    """
    storage_path = document.storage_path
    if not storage_path:
        document.status = "error"
        document.error_message = "Aucun chemin de stockage défini."
        await session.commit()
        return

    path = Path(storage_path)
    if not path.exists():
        document.status = "error"
        document.error_message = "Fichier introuvable sur le disque."
        await session.commit()
        return

    extension = path.suffix.lower()
    if extension not in EXTENSIONS:
        document.status = "error"
        document.error_message = f"Format non supporté : {extension}"
        await session.commit()
        return

    document.status = "processing"
    await session.commit()

    try:
        # 1. Parsing du document
        parsed = parse_document(path, extension)

        all_sections = []
        for page in parsed.pages:
            if not page.text or not page.text.strip():
                continue
            # 2. Normalisation du texte
            normalized = normalize_text(page.text)
            if not normalized:
                continue
            # 3. Segmentation en sections
            sections = segment_text(normalized, page_number=page.page_number)
            all_sections.extend(sections)

        # 4. Chunking
        chunks = chunk_sections(all_sections, chunk_size=chunk_size, overlap=overlap)

        # 5. Persistance des chunks
        chunk_models: list[DocumentChunk] = []
        for chunk in chunks:
            chunk_models.append(DocumentChunk(
                document_id=document.id,
                project_id=document.project_id,
                page_number=chunk.page_number,
                section=chunk.section,
                chunk_index=chunk.chunk_index,
                content=chunk.content,
                char_count=len(chunk.content),
                token_count=count_tokens(chunk.content),
            ))
        if chunk_models:
            session.add_all(chunk_models)
            await session.flush()

        # 6. Création des Knowledge Items à partir des chunks (déterministe)
        knowledge_items = _extract_knowledge_items(
            document=document,
            chunks=chunks,
        )
        if knowledge_items:
            session.add_all(knowledge_items)

        # 7. Analyse IA des chunks (si un modèle est choisi) → items structurés FEATURE/BENEFIT/PROOF...
        await _enrich_knowledge_with_ai(
            session=session,
            document=document,
            chunks=chunks,
            model=model,
        )

        # 8. Mise à jour du statut
        document.status = "done"
        document.error_message = None
        await session.commit()
        logger.info(
            "Document %s traité : %d chunks, %d knowledge items",
            document.filename,
            len(chunks),
            len(knowledge_items),
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("Échec du traitement du document %s", document.filename)
        await session.rollback()
        document.status = "error"
        document.error_message = str(exc)[:500]
        await session.commit()


async def _enrich_knowledge_with_ai(
    session: AsyncSession,
    document: Document,
    chunks: list,
    model: str | None = None,
) -> None:
    """Fait passer les chunks dans le LLM pour produire des items de connaissance structurés."""
    if not chunks:
        return

    # Récupère le modèle du projet (défaut du projet si pas passé en paramètre)
    effective_model = model
    if not effective_model:
        result = await session.execute(select(Project).where(Project.id == document.project_id))
        project = result.scalar_one_or_none()
        effective_model = getattr(project, "ai_model", None) if project else None

    if not effective_model:
        return

    try:
        gateway = get_ai_gateway()
    except AIProviderNotConfigured:
        return
    if gateway._provider is None:
        return

    # Construit un contexte à partir des chunks (limité en taille)
    parts: list[str] = []
    total = 0
    for chunk in chunks[:12]:
        snippet = chunk.content.strip()
        if not snippet or len(snippet) < 20:
            continue
        parts.append(f"- [{chunk.section or 'section'}] {snippet[:600]}")
        total += len(snippet[:600])
        if total > 9000:
            break

    if not parts:
        return

    user_prompt = (
        "Tu es un analyste expert. À partir des extraits de documents fournis, identifie les éléments "
        "de connaissance structurés de type FEATURE, BENEFIT, PROOF, CONSTRAINT, MARKET, PRICE ou TEXT. "
        "Pour chaque élément, donne item_type, content et confidence (0-1). "
        "Réponds UNIQUEMENT en JSON conforme au schéma demandé.\n\n"
        + "\n".join(parts)
    )

    messages = [
        ChatMessage(role="system", content="Tu analyses des documents et produis des éléments de connaissance structurés en JSON."),
        ChatMessage(role="user", content=user_prompt),
    ]

    request = AIRequest(
        task_type="knowledge_extraction",
        privacy_level="INTERNAL",
        language="fr",
        quality_requirement="MEDIUM",
        messages=messages,
        temperature=0.2,
        max_tokens=3000,
        response_format=_KNOWLEDGE_JSON_SCHEMA,
        model=effective_model,
    )

    try:
        response = await gateway.complete(request)
    except AIProviderError:
        return

    if response.structured is None:
        return

    raw_items = response.structured.get("items", [])
    created: list[KnowledgeItem] = []
    for item in raw_items:
        try:
            item_type = str(item.get("item_type", "TEXT")).upper()
            content = str(item.get("content", "")).strip()
            if not content or len(content) < 10:
                continue
            confidence = float(item.get("confidence", 0.8))
            created.append(KnowledgeItem(
                project_id=document.project_id,
                document_id=document.id,
                item_type=item_type,
                content=content,
                confidence=confidence,
                source_ref=document.filename,
                language="fr",
            ))
        except Exception:  # noqa: BLE001
            continue

    if created:
        session.add_all(created)


def _extract_knowledge_items(
    document: Document,
    chunks: list,
) -> list[KnowledgeItem]:
    """Crée des Knowledge Items à partir des chunks.

    Pour le moment, on crée un item de type 'TEXT' par chunk contenant
    du contenu significatif.
    """
    items: list[KnowledgeItem] = []
    for chunk in chunks:
        content = chunk.content.strip()
        if not content or len(content) < 20:
            continue
        source_ref = _build_source_ref(document.filename, chunk.page_number, chunk.section)
        items.append(KnowledgeItem(
            project_id=document.project_id,
            document_id=document.id,
            item_type="TEXT",
            content=content,
            confidence=1.0,
            source_ref=source_ref,
            language="fr",
        ))
    return items


def _build_source_ref(filename: str, page_number: int | None, section: str | None) -> str:
    """Construit une référence de source lisible."""
    parts = [filename]
    if page_number:
        parts.append(f"p.{page_number}")
    if section:
        parts.append(f"§ {section}")
    return " · ".join(parts)
