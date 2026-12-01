from app.ai.providers.base import AIProvider
from app.ai.schemas import AIRequest, AIResponse
from app.common.errors import AIProviderNotConfigured


class AIGateway:
    """Point d'entrée unique vers un fournisseur. T1 n'en branche aucun."""

    def __init__(self, provider: AIProvider | None = None) -> None:
        self._provider = provider

    async def complete(self, request: AIRequest) -> AIResponse:
        if self._provider is None:
            raise AIProviderNotConfigured()
        return await self._provider.complete(request)
