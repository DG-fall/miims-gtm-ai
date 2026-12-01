"""Content Factory: generate_asset_ai.py.

Génère un asset individuel via le LLM configuré (OpenRouter / OpenAI),
en tenant compte des instructions utilisateur (prompt) et du contexte projet.
"""
from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gateway import AIGateway
from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest, ChatMessage
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.asset import Asset
from app.db.models.claim import Claim
from app.db.models.project import Project
from app.db.models.strategy import Strategy

logger = logging.getLogger(__name__)

# Description de chaque type d'asset pour guider le LLM
_ASSET_GUIDES: dict[str, str] = {
    "VALUE_PROPOSITION": (
        "Proposition de valeur : message central clair (1-2 phrases), bénéfices clés, "
        "preuves factuelles, et appel à l'action. Ton professionnel et percutant."
    ),
    "ONE_PAGER": (
        "One-Pager produit : synthèse commerciale d'une page avec proposition de valeur, "
        "profil client idéal (ICP), problèmes résolus, bénéfices, preuves et CTA."
    ),
    "EMAIL": (
        "Email de prospection : objet accrocheur (<80 caractères), accroche sur un enjeu client, "
        "valeur proposée avec bénéfices concrets, preuve sourcée, et CTA clair. "
        "Ton personnalisé et humain, pas de jargon."
    ),
    "PITCH_DECK": (
        "Pitch Deck structuré : 7 slides (titre, problème, solution, marché, bénéfices, preuves, CTA). "
        "Chaque slide doit être concise et percutante."
    ),
    "SOCIAL_POST": (
        "Post LinkedIn : accroche forte qui attire l'attention, développement utile et factuel "
        "avec preuves vérifiables, conclusion engageante avec appel à la conversation. "
        "Ton professionnel mais accessible, hashtags pertinents."
    ),
    "LANDING_PAGE": (
        "Landing Page : H1 percutant, sous-titre de bénéfice, fonctionnalités clés, "
        "preuves sociales, et CTA clair. Structure en Markdown."
    ),
}

_ASSET_JSON_SCHEMA: dict[str, Any] = {
    "type": "json_schema",
    "json_schema": {
        "name": "gtm_asset",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "title": {"type": "string", "description": "Titre court de l'asset."},
                "content": {"type": "string", "description": "Contenu complet de l'asset, prêt à l'emploi."},
            },
            "required": ["title", "content"],
            "additionalProperties": False,
        },
    },
}


def _build_asset_prompt(
    project: Project,
    asset_type: str,
    strategy: Strategy | None,
    claims: list[Claim],
) -> list[ChatMessage]:
    product = project.product_service or project.name
    target = project.target_customer or "vos prospects"

    context_lines = [
        f"Produit/Service : {product}",
        f"Marché cible : {project.target_market or 'non précisé'}",
        f"Client cible : {target}",
        f"Objectif : {project.objective or 'non précisé'}",
    ]
    if strategy:
        context_lines.extend([
            f"Proposition de valeur : {strategy.value_proposition or ''}",
            f"ICP : {strategy.icp or ''}",
            f"Points de douleur : {strategy.pain_points or ''}",
            f"Bénéfices : {strategy.benefits or ''}",
            f"Messages clés : {strategy.key_messages or ''}",
            f"Objections : {strategy.objections or ''}",
            f"CTA : {strategy.cta or ''}",
        ])
    claims_lines = [f"- {c.text} ({c.source_ref or 'source'})" for c in claims[:5]]

    guide = _ASSET_GUIDES.get(asset_type, "Génère un contenu marketing structuré.")

    system = (
        "Tu es un copywriter expert en marketing B2B et Go-To-Market. "
        "Tu génères des contenus marketing de haute qualité, précis et orientés conversion, "
        "en t'appuyant STRICTEMENT sur les informations fournies (stratégie, claims, sources). "
        "N'invente pas de chiffres, statistiques ou témoignages non présents dans les sources. "
        "Si une information manque, indique-le avec [À compléter]. "
        "Réponds UNIQUEMENT en JSON conforme au schéma demandé (title + content)."
    )
    user = (
        f"## Contexte projet\n" + "\n".join(context_lines) + "\n\n"
        f"## Preuves disponibles (claims)\n" + ("\n".join(claims_lines) if claims_lines else "(aucune)") + "\n\n"
        f"## Type d'asset à générer\n{guide}\n\n"
        f"Génère le contenu de cet asset en JSON avec les champs title et content."
    )
    return [
        ChatMessage(role="system", content=system),
        ChatMessage(role="user", content=user),
    ]


async def generate_asset_with_ai(
    project: Project,
    asset_type: str,
    model: str | None = None,
    prompt: str | None = None,
    strategy: Strategy | None = None,
    claims: list[Claim] | None = None,
    gateway: AIGateway | None = None,
) -> tuple[str, str]:
    """Génère le contenu d'un asset via le LLM. Retourne (title, content)."""
    claims = claims or []
    gateway = gateway or get_ai_gateway()
    if gateway._provider is None:
        raise AIProviderNotConfigured()

    effective_model = model or getattr(project, "ai_model", None) or gateway._default_model

    messages = _build_asset_prompt(project, asset_type, strategy, claims)
    if prompt:
        messages.append(ChatMessage(role="user", content=f"Instructions utilisateur : {prompt}"))

    request = AIRequest(
        task_type="asset_generation",
        privacy_level="INTERNAL",
        language=project.primary_language or "fr",
        quality_requirement="HIGH",
        messages=messages,
        temperature=0.4,
        max_tokens=3000,
        response_format=_ASSET_JSON_SCHEMA,
        model=effective_model,
        user_instruction=prompt,
    )
    response = await gateway.complete(request)

    if response.structured is None:
        raise RuntimeError("Le LLM n'a pas retourné de JSON structuré pour l'asset.")

    structured = response.structured
    title = structured.get("title") or f"Contenu — {project.product_service or project.name}"
    content = structured.get("content") or ""
    return title, content