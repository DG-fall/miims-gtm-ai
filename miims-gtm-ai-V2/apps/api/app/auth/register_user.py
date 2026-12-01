from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.passwords import hash_password
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import RegisterRequest
from app.common.errors import EmailAlreadyRegistered
from app.db.models.user import User


async def register_user(session: AsyncSession, payload: RegisterRequest) -> User:
    email = payload.email.lower()
    repository = SqlUserRepository(session)
    if await repository.get_by_email(email) is not None:
        raise EmailAlreadyRegistered()
    user = User(email=email, password_hash=hash_password(payload.password))
    await repository.add(user)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise EmailAlreadyRegistered() from exc
    await session.refresh(user)
    return user
