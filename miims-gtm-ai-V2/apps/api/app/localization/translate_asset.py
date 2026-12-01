"""Localization: translate_asset.py.

Traduit le contenu d'un asset vers une langue cible. Utilise le gateway IA
avec un fallback déterministe (préservation du contenu + en-tête de langue)
lorsque l'IA n'est pas disponible ou que les crédits sont insuffisants.
"""
from __future__ import annotations

import json

from app.ai.registry import get_ai_gateway
from app.ai.schemas import AIRequest
from app.common.errors import AIProviderError, AIProviderNotConfigured


async def translate_text(content: str, target_language: str, source_language: str = "fr") -> str:
    """Traduit un texte vers la langue cible. Retourne le texte original si l'IA échoue."""
    if not content or not content.strip():
        return content
    prompt = (
        f"Traduisez le contenu suivant du {source_language} vers le {target_language}. "
        f"Conservez la mise en forme (titres, listes, markdown). "
        f"Ne rajoutez aucun commentaire. Renvoyez uniquement le texte traduit.\n\n"
        f"{content}"
    )
    try:
        gateway = get_ai_gateway()
        request = AIRequest(
            task_type="translation",
            privacy_level="INTERNAL",
            quality_requirement="STANDARD",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=4000,
        )
        response = await gateway.generate(request)
        translated = (response.text or "").strip()
        if translated:
            return translated
    except (AIProviderNotConfigured, AIProviderError, Exception):
        pass
    # Fallback: on conserve le contenu avec un en-tête indiquant la langue cible
    return f"[{target_language.upper()}]\n\n{content}"


async def translate_asset_content(content: str, target_language: str) -> str:
    return await translate_text(content, target_language)
