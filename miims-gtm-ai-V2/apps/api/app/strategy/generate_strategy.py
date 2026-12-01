"""GTM Strategy: generate_strategy.py.

Génère une stratégie GTM réelle à partir des Knowledge Items du projet et du
contexte projet, via le LLM configuré (OpenRouter / OpenAI).
"""
from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gateway import AIGateway
from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest, ChatMessage
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.strategy.schemas import GeneratedStrategy

logger = logging.getLogger(__name__)

# Schéma JSON pour contraindre la sortie du LLM
_STRATEGY_JSON_SCHEMA: dict[str, Any] = {
    "type": "json_schema",
    "json_schema": {
        "name": "gtm_strategy",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "value_proposition": {"type": "string", "description": "Proposition de valeur principale, 1-2 phrases."},
                "icp": {"type": "string", "description": "Profil client idéal (ICP) : secteur, taille, rôle, douleurs."},
                "pain_points": {"type": "string", "description": "3 à 5 points de douleur principaux du client cible."},
                "benefits": {"type": "string", "description": "3 à 5 bénéfices clés pour le client."},
                "key_messages": {"type": "string", "description": "3 à 5 messages clés à délivrer."},
                "objections": {"type": "string", "description": "3 à 5 objections potentielles et leurs réponses."},
                "cta": {"type": "string", "description": "Call-to-action principal, clair et actionnable."},
            },
            "required": ["value_proposition", "icp", "pain_points", "benefits", "key_messages", "objections", "cta"],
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
    """Construit un contexte textuel à partir des Knowledge Items."""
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
        "Tu es un expert stratégique en Go-To-Market (GTM) B2B. "
        "Tu analyses les éléments de connaissance fournis (provenant des documents du projet) "
        "et tu génères une stratégie GTM structurée, précise et fondée sur les preuves disponibles. "
        "N'invente pas de chiffres non présents dans les sources. Si une information manque, "
        "indique-le clairement. Réponds UNIQUEMENT en JSON conforme au schéma demandé."
    )
    user = (
        f"## Contexte projet\n{project_ctx}\n\n"
        f"## Éléments de connaissance (sources)\n{knowledge_ctx}\n\n"
        "Génère la stratégie GTM en JSON avec les champs : "
        "value_proposition, icp, pain_points, benefits, key_messages, objections, cta."
    )
    messages = [
        ChatMessage(role="system", content=system),
        ChatMessage(role="user", content=user),
    ]
    return messages


async def generate_strategy_from_knowledge(
    project: Project,
    knowledge_items: list[KnowledgeItem],
    model: str | None = None,
    prompt: str | None = None,
    gateway: AIGateway | None = None,
) -> GeneratedStrategy:
    """Génère une stratégie GTM via le LLM et valide la sortie avec Pydantic."""
    from app.ai.registry import get_ai_gateway

    gateway = gateway or get_ai_gateway()
    if gateway._provider is None:
        raise AIProviderNotConfigured()

    # Utilise le modèle explicite, puis le modèle du projet, puis le défaut config
    effective_model = model or getattr(project, "ai_model", None) or gateway._default_model

    messages = _build_prompt(project, knowledge_items)
    if prompt:
        messages.append(ChatMessage(role="user", content=f"Instructions utilisateur : {prompt}"))
    request = AIRequest(
        task_type="strategy_generation",
        privacy_level="INTERNAL",
        language=project.primary_language or "fr",
        quality_requirement="HIGH",
        messages=messages,
        temperature=0.3,
        max_tokens=4000,
        response_format=_STRATEGY_JSON_SCHEMA,
        model=effective_model,
        user_instruction=prompt,
    )
    response = await gateway.complete(request)

    if response.structured is None:
        raise RuntimeError("Le LLM n'a pas retourné de JSON structuré pour la stratégie.")

    return GeneratedStrategy.model_validate(response.structured)
