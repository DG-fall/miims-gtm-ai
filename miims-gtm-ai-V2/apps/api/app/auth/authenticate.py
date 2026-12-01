from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.passwords import verify_password
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import LoginRequest, TokenResponse
from app.auth.tokens import create_access_token
from app.common.errors import InvalidCredentials
from app.config import get_settings


async def authenticate(session: AsyncSession, payload: LoginRequest) -> TokenResponse:
    user = await SqlUserRepository(session).get_by_email(payload.email.lower())
    if user is None or not verify_password(payload.password, user.password_hash):
        raise InvalidCredentials()
    if not user.is_active:
        raise InvalidCredentials("Compte désactivé.")
    settings = get_settings()
    return TokenResponse(
        access_token=create_access_token(user.id),
        expires_in=settings.auth_token_ttl_minutes * 60,
    )
