from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.authenticate import authenticate
from app.auth.current_user import get_current_user
from app.auth.register_user import register_user
from app.auth.schemas import LoginRequest, RegisterRequest, TokenResponse, UserRead
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=201)
async def register_route(
    payload: RegisterRequest,
    session: AsyncSession = Depends(get_db_session),
) -> UserRead:
    user = await register_user(session, payload)
    return UserRead.model_validate(user)


@router.post("/login", response_model=TokenResponse)
async def login_route(
    payload: LoginRequest,
    session: AsyncSession = Depends(get_db_session),
) -> TokenResponse:
    return await authenticate(session, payload)


@router.get("/me", response_model=UserRead)
async def me_route(
    current_user: User = Depends(get_current_user),
) -> UserRead:
    return UserRead.model_validate(current_user)
