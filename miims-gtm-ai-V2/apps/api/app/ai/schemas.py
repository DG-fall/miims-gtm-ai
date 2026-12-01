from typing import Any, Literal
from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class AIRequest(BaseModel):
    task_type: str
    privacy_level: Literal["PUBLIC", "INTERNAL", "CONFIDENTIAL"] = "INTERNAL"
    language: Literal["fr", "en"] = "fr"
    quality_requirement: Literal["LOW", "MEDIUM", "HIGH"] = "MEDIUM"
    context_size: int = 0
    max_cost_usd: float | None = None
    # Conversation / prompt à envoyer au modèle
    messages: list[ChatMessage] = Field(default_factory=list)
    # Modèle cible (optionnel, sinon défini par le provider)
    model: str | None = None
    # Température (0.0 = déterministe, 1.0 = créatif)
    temperature: float = 0.3
    # Tokens max en sortie
    max_tokens: int | None = None
    # Schéma JSON pour réponse structurée (response_format)
    response_format: dict[str, Any] | None = None
    # Stop sequences
    stop: list[str] | None = None
    # Instruction utilisateur libre (injectée comme message user additionnel)
    user_instruction: str | None = None


class AIResponse(BaseModel):
    text: str | None = None
    structured: dict | None = None
    provider: str
    model: str
    input_tokens: int | None = None
    output_tokens: int | None = None
    latency_ms: int
