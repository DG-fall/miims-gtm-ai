"""AI layer: router.py.

Routes de diagnostic et d'exploration du fournisseur IA.
"""
from __future__ import annotations

from fastapi import APIRouter

from app.ai.health import get_ai_health

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/health")
async def ai_health() -> dict:
    """Retourne l'état de santé du provider IA configuré."""
    return get_ai_health()
