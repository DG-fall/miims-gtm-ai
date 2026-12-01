"""AI layer: registry.py.

Construit le provider IA adapté en fonction de la configuration. Fournit un point
d'entrée unique pour obtenir une instance d'AIGateway correctement configurée.
"""
from __future__ import annotations

import logging
from functools import lru_cache

from app.ai.gateway import AIGateway
from app.ai.providers.base import AIProvider
from app.ai.providers.openrouter import OpenRouterProvider
from app.ai.providers.generic_openai import GenericOpenAIProvider
from app.config import get_settings

logger = logging.getLogger(__name__)


def _build_provider() -> AIProvider | None:
    """Construit le provider IA selon la configuration.

    Retourne None si aucun provider n'est configuré (clé API manquante)."""
    settings = get_settings()
    provider_name = settings.ai_provider

    if provider_name == "openrouter":
        if not settings.openrouter_api_key:
            logger.warning("OPENROUTER_API_KEY non défini — provider IA désactivé.")
            return None
        return OpenRouterProvider(
            api_key=settings.openrouter_api_key,
            base_url=settings.openrouter_base_url,
            default_model=settings.openrouter_default_model,
        )

    if provider_name == "openai":
        if not settings.openai_api_key:
            logger.warning("OPENAI_API_KEY non défini — provider IA désactivé.")
            return None
        return GenericOpenAIProvider(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            default_model=settings.openai_default_model,
            provider_name="openai",
        )

    logger.warning("Provider IA '%s' non supporté — IA désactivée.", provider_name)
    return None


@lru_cache
def get_ai_gateway() -> AIGateway:
    """Retourne une instance singleton d'AIGateway configurée."""
    provider = _build_provider()
    return AIGateway(provider=provider)
