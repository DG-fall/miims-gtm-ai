"""Evidence / Source-to-Claim: extract_claims.py.

Extrait les affirmations (claims) à partir des Knowledge Items d'un projet
via le LLM. Chaque claim est lié à une source (document/page/chunk).
Une affirmation sans preuve ne doit pas être automatiquement marquée vérifiée.
"""
from __future__ import annotations

import logging
from typing import Any

from pydantic import BaseModel, Field

from app.ai.gateway import AIGateway
from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest, ChatMessage
from app.common.errors import AIProviderNotConfigured
from app.db.models.knowledge_item import KnowledgeItem

logger = logging.getLogger(__name__)


class ExtractedClaim(BaseModel):
    """Un claim extrait par le LLM."""
    text: str = Field(..., description="L'affirmation formulée clairement.")
    claim_type: str = Field(..., description="Type: BENEFIT, FEATURE, PERFORMANCE, PROOF, DIFFERENTIATOR, OTHER.")
    source_excerpt: str = Field(..., description="Extrait exact de la source qui justifie ce claim.")
    source_ref: str = Field(..., description="Référence de la source (document · page · section).")


_CLAIMS_JSON_SCHEMA: dict[str, Any] = {
    "type": "json_schema",
    "json_schema": {
        "name": "extracted_claims",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "claims": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "text": {"type": "string", "description": "L'affirmation formulée clairement."},
                            "claim_type": {"type": "string", "description": "BENEFIT, FEATURE, PERFORMANCE, PROOF, DIFFERENTIATOR, OTHER."},
                            "source_excerpt": {"type": "string", "description": "Extrait exact de la source qui justifie ce claim."},
                            "source_ref": {"type": "string", "description": "Référence de la source (document · page · section)."},
                        },
                        "required": ["text", "claim_type", "source_excerpt", "source_ref"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["claims"],
            "additionalProperties": False,
        },
    },
}


def _build_knowledge_context(knowledge_items: list[KnowledgeItem], max_chars: int = 15000) -> str:
    parts: list[str] = []
    total = 0
    for ki in knowledge_items:
        if total + len(ki.content) > max_chars:
            break
        source = ki.source_ref or "source inconnue"
        parts.append(f"[{ki.item_type}] {ki.content}\n  — source: {source}")
        total += len(ki.content)
    return "\n\n".join(parts) if parts else "(aucune donnée)"


def _build_prompt(knowledge_items: list[KnowledgeItem]) -> list[ChatMessage]:
    knowledge_ctx = _build_knowledge_context(knowledge_items)
    system = (
        "Tu es un analyste spécialisé dans l'extraction d'affirmations vérifiables à partir de documents. "
        "Pour chaque élément de connaissance fourni, extrais les affirmations (claims) factuelles, mesurables, "
        "et vérifiables. N'extrais pas d'opinions ou de spéculations. Chaque claim DOIT être accompagné d'un "
        "extrait exact de la source (source_excerpt) et de la référence (source_ref). "
        "Si un élément ne contient pas d'affirmation vérifiable, ignore-le. "
        "Réponds UNIQUEMENT en JSON conforme au schéma demandé."
    )
    user = (
        f"## Éléments de connaissance\n{knowledge_ctx}\n\n"
        "Extrais les claims vérifiables en JSON avec le champ 'claims' (tableau d'objets contenant "
        "text, claim_type, source_excerpt, source_ref)."
    )
    messages = [
        ChatMessage(role="system", content=system),
        ChatMessage(role="user", content=user),
    ]
    return messages


async def extract_claims_from_knowledge(
    knowledge_items: list[KnowledgeItem],
    model: str | None = None,
    prompt: str | None = None,
    gateway: AIGateway | None = None,
) -> list[ExtractedClaim]:
    """Extrait les claims à partir des Knowledge Items via le LLM."""
    if not knowledge_items:
        return []

    from app.ai.registry import get_ai_gateway

    gateway = gateway or get_ai_gateway()
    if gateway._provider is None:
        raise AIProviderNotConfigured()

    # Utilise le modèle explicite, puis le modèle config, puis le défaut
    effective_model = model or getattr(gateway._provider, "_default_model", None)

    messages = _build_prompt(knowledge_items)
    if prompt:
        messages.append(ChatMessage(role="user", content=f"Instructions utilisateur : {prompt}"))
    request = AIRequest(
        task_type="claim_extraction",
        privacy_level="INTERNAL",
        quality_requirement="HIGH",
        messages=messages,
        temperature=0.1,
        max_tokens=4000,
        response_format=_CLAIMS_JSON_SCHEMA,
        model=effective_model,
        user_instruction=prompt,
    )
    response = await gateway.complete(request)

    if response.structured is None:
        logger.warning("Réponse non structurée pour l'extraction de claims.")
        return []

    raw_claims = response.structured.get("claims", [])
    claims: list[ExtractedClaim] = []
    for item in raw_claims:
        try:
            claims.append(ExtractedClaim.model_validate(item))
        except Exception as exc:  # noqa: BLE001
            logger.warning("Claim invalide ignoré: %s — %s", item, exc)
    return claims
