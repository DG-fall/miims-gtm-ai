import pytest

from app.ai.gateway import AIGateway
from app.ai.schemas import AIRequest
from app.common.errors import AIProviderNotConfigured


@pytest.mark.asyncio
async def test_gateway_rejects_when_no_provider_is_configured() -> None:
    gateway = AIGateway()
    request = AIRequest(
        task_type="unused",
        privacy_level="INTERNAL",
        language="fr",
        quality_requirement="LOW",
    )
    with pytest.raises(AIProviderNotConfigured) as caught:
        await gateway.complete(request)
    assert caught.value.code == "AI_PROVIDER_NOT_CONFIGURED"
