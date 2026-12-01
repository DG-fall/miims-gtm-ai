"""AI provider adapter: generic_openai.py.

Implémentation générique compatible avec l'API OpenAI (et OpenRouter qui
expose la même interface). Gère les appels de chat completion avec support
du JSON mode (response_format) et le streaming éventuel.
"""
from __future__ import annotations

import json
import logging
import time
from typing import Any

import httpx

from app.ai.providers.base import AIProvider
from app.ai.schemas import AIRequest, AIResponse
from app.common.errors import AIProviderError

logger = logging.getLogger(__name__)


class GenericOpenAIProvider(AIProvider):
    """Provider générique compatible OpenAI / OpenRouter."""

    name = "generic_openai"

    def __init__(
        self,
        api_key: str,
        base_url: str,
        default_model: str,
        provider_name: str = "openrouter",
        timeout: float = 120.0,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._default_model = default_model
        self._provider_name = provider_name
        self._timeout = timeout
        self._client = httpx.AsyncClient(timeout=timeout)

    async def complete(self, request: AIRequest) -> AIResponse:
        if not request.messages:
            raise ValueError("Aucun message fourni pour l'appel IA.")

        model = request.model or self._default_model
        payload: dict[str, Any] = {
            "model": model,
            "messages": [m.model_dump() for m in request.messages],
            "temperature": request.temperature,
        }
        if request.max_tokens is not None:
            payload["max_tokens"] = request.max_tokens
        if request.stop:
            payload["stop"] = request.stop
        if request.response_format is not None:
            payload["response_format"] = request.response_format

        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        # OpenRouter accepte un en-tête HTTP-Referer pour le tracking
        if self._provider_name == "openrouter":
            headers["HTTP-Referer"] = "https://miims-gtm-ai.local"
            headers["X-Title"] = "MIIMS GTM AI"

        start = time.perf_counter()
        try:
            resp = await self._client.post(
                f"{self._base_url}/chat/completions",
                headers=headers,
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
        except httpx.HTTPStatusError as exc:
            logger.error("Erreur HTTP %s du provider %s: %s", exc.response.status_code, self._provider_name, exc.response.text)
            raise AIProviderError(f"Erreur du fournisseur IA ({exc.response.status_code}): {exc.response.text[:200]}") from exc
        except httpx.HTTPError as exc:
            logger.error("Erreur réseau avec le provider %s: %s", self._provider_name, exc)
            raise
        latency_ms = int((time.perf_counter() - start) * 1000)

        choice = data["choices"][0]
        message = choice.get("message", {})
        content = message.get("content") or ""
        finish_reason = choice.get("finish_reason")

        structured: dict | None = None
        text: str | None = content
        if request.response_format is not None and content:
            try:
                structured = json.loads(content)
                text = None
            except json.JSONDecodeError:
                logger.warning("Réponse non-JSON malgré response_format: %s", content[:200])

        usage = data.get("usage", {})
        return AIResponse(
            text=text,
            structured=structured,
            provider=self._provider_name,
            model=model,
            input_tokens=usage.get("prompt_tokens"),
            output_tokens=usage.get("completion_tokens"),
            latency_ms=latency_ms,
        )

    async def aclose(self) -> None:
        await self._client.aclose()
