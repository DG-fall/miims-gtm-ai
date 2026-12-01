from typing import Protocol

from app.ai.schemas import AIRequest, AIResponse


class AIProvider(Protocol):
    name: str

    async def complete(self, request: AIRequest) -> AIResponse: ...
