"""AI layer: health.py.

Vérifie l'état du fournisseur IA configuré et retourne un diagnostic
utilisable par le frontend pour afficher si l'IA est disponible.
"""
from __future__ import annotations

from typing import Any

from app.ai.registry import get_ai_gateway
from app.config import get_settings


def get_ai_health() -> dict[str, Any]:
    """Retourne l'état de santé du provider IA."""
    settings = get_settings()
    gateway = get_ai_gateway()
    provider = gateway._provider
    configured = provider is not None
    return {
        "configured": configured,
        "provider": settings.ai_provider if configured else None,
        "model": getattr(provider, "default_model", None) if configured else None,
        "message": (
            "IA opérationnelle."
            if configured
            else f"Provider IA '{settings.ai_provider}' non configuré (clé API manquante)."
        ),
    }
