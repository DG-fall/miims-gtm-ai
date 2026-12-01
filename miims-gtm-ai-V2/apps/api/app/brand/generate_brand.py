"""Brand: generate_brand.py.

Génère un Brand Kit complet à partir des Knowledge Items du projet et du
contexte projet, via le LLM configuré (OpenRouter / OpenAI).
"""
from __future__ import annotations

import json
import logging
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gateway import AIGateway
from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest, ChatMessage
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.brand_kit import BrandKit
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project

logger = logging.getLogger(__name__)

_BRAND_JSON_SCHEMA: dict[str, Any] = {
    "type": "json_schema",
    "json_schema": {
        "name": "brand_kit",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "tone": {
                    "type": "string",
                    "enum": ["expert", "business", "direct", "bold", "friendly", "formal"],
                    "description": "Ton de voix principal pour la marque."
                },
                "brand_name": {
                    "type": "string",
                    "description": "Nom de la marque (si différent du nom du projet)."
                },
                "tagline": {
                    "type": "string",
                    "description": "Slogan court et percutant (max 10 mots)."
                },
                "forbidden_words": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Mots interdits dans les communications (jargon, termes négatifs, etc.)."
                },
                "mandatory_terms": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Termes obligatoires à inclure (nom produit, valeurs clés, etc.)."
                },
                "style_notes": {
                    "type": "string",
                    "description": "Notes de style additionnelles (longueur phrases, ponctuation, émojis, etc.)."
                },
            },
            "required": ["tone", "brand_name", "tagline", "forbidden_words", "mandatory_terms", "style_notes"],
            "additionalProperties": False,
        },
    },
}


def _build_project_context(project: Project) -> str:
    lines = [
        f"Produit/Service : {project.product_service or project.name}",
        f"Marché cible : {project.target_market or 'non précisé'}",
        f"Client cible : {project.target_customer or 'non précisé'}",
        f"Objectif : {project.objective or 'non précisé'}",
    ]
    return "\n".join(lines)


def _build_knowledge_context(knowledge_items: list[KnowledgeItem], max_chars: int = 12000) -> str:
    parts: list[str] = []
    total = 0
    for ki in knowledge_items:
        snippet = ki.content
        if total + len(snippet) > max_chars:
            break
        source = ki.source_ref or "source inconnue"
        parts.append(f"[{ki.item_type}] {snippet}\n  — source: {source}")
        total += len(snippet)
    return "\n\n".join(parts) if parts else "(aucun élément de connaissance disponible)"


def _build_prompt(project: Project, knowledge_items: list[KnowledgeItem]) -> list[ChatMessage]:
    project_ctx = _build_project_context(project)
    knowledge_ctx = _build_knowledge_context(knowledge_items)

    system = (
        "Tu es un expert en branding B2B et identité de marque. "
        "Tu analyses les éléments de connaissance fournis (provenant des documents du projet) "
        "et tu génères un Brand Kit structuré, cohérent et différenciant. "
        "Le Brand Kit doit inclure : ton de voix, nom de marque, tagline, "
        "mots interdits, termes obligatoires, et notes de style. "
        "Base-toi uniquement sur les informations disponibles. "
        "Réponds UNIQUEMENT en JSON conforme au schéma demandé."
    )
    user = (
        f"## Contexte projet\n{project_ctx}\n\n"
        f"## Éléments de connaissance (sources)\n{knowledge_ctx}\n\n"
        "Génère le Brand Kit en JSON avec les champs : "
        "tone (expert/business/direct/bold/friendly/formal), brand_name, tagline, "
        "forbidden_words (array), mandatory_terms (array), style_notes."
    )
    return [
        ChatMessage(role="system", content=system),
        ChatMessage(role="user", content=user),
    ]


async def generate_brand_kit_from_knowledge(
    project: Project,
    knowledge_items: list[KnowledgeItem],
    model: str | None = None,
    prompt: str | None = None,
    session: AsyncSession | None = None,
    gateway: AIGateway | None = None,
) -> BrandKit:
    """Génère un Brand Kit via le LLM et persiste en base."""
    gateway = gateway or get_ai_gateway()
    if gateway._provider is None:
        raise AIProviderNotConfigured()

    # Utilise le modèle explicite, puis le modèle du projet, puis le défaut config
    effective_model = model or getattr(project, "ai_model", None) or gateway._default_model

    messages = _build_prompt(project, knowledge_items)
    if prompt:
        messages.append(ChatMessage(role="user", content=f"Instructions utilisateur : {prompt}"))
    request = AIRequest(
        task_type="brand_generation",
        privacy_level="INTERNAL",
        language=project.primary_language or "fr",
        quality_requirement="HIGH",
        messages=messages,
        temperature=0.4,
        max_tokens=3000,
        response_format=_BRAND_JSON_SCHEMA,
        model=effective_model,
        user_instruction=prompt,
    )
    response = await gateway.complete(request)

    if response.structured is None:
        raise RuntimeError("Le LLM n'a pas retourné de JSON structuré pour le Brand Kit.")

    data = response.structured

    # Crée ou met à jour le BrandKit
    existing = None
    if session:
        result = await session.execute(select(BrandKit).where(BrandKit.project_id == project.id))
        existing = result.scalar_one_or_none()

    if existing:
        kit = existing
    else:
        kit = BrandKit(project_id=project.id)

    kit.tone = data.get("tone", "professional")
    kit.brand_name = data.get("brand_name", project.name)
    kit.tagline = data.get("tagline")
    kit.forbidden_words = json.dumps(data.get("forbidden_words", []))
    kit.mandatory_terms = json.dumps(data.get("mandatory_terms", []))
    kit.style_notes = data.get("style_notes")

    if session:
        session.add(kit)
        await session.commit()
        await session.refresh(kit)

    return kit