"""AI provider adapter: openrouter.py.

OpenRouter expose une API compatible OpenAI. On réutilise GenericOpenAIProvider
en configurant la base URL et le modèle par défaut d'OpenRouter.
"""
from app.ai.providers.generic_openai import GenericOpenAIProvider


class OpenRouterProvider(GenericOpenAIProvider):
    """Provider OpenRouter (https://openrouter.ai)."""

    name = "openrouter"

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://openrouter.ai/api/v1",
        default_model: str = "openai/gpt-4o-mini",
        **kwargs,
    ) -> None:
        super().__init__(
            api_key=api_key,
            base_url=base_url,
            default_model=default_model,
            provider_name="openrouter",
            **kwargs,
        )
