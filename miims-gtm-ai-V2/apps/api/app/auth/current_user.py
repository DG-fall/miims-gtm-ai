from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.repository_sql import SqlUserRepository
from app.auth.tokens import decode_access_token
from app.common.errors import InvalidToken
from app.db.models.user import User
from app.db.session import get_db_session

_bearer = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: AsyncSession = Depends(get_db_session),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise InvalidToken("Jeton d'authentification manquant.")
    user_id = decode_access_token(credentials.credentials)
    user = await SqlUserRepository(session).get_by_id(user_id)
    if user is None:
        raise InvalidToken()
    return user
