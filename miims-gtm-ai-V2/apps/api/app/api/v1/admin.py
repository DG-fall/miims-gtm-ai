"""Routes d'administration RBAC (ADMIN et SUPER_ADMIN).

L'ADMIN ne peut gérer que les utilisateurs de sa propre organisation.
Le SUPER_ADMIN a une portée globale.
"""
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.audit_service import log_audit_event
from app.auth.dependencies import require_admin, require_super_admin
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import UserCreate, UserListItem, UserRead, UserUpdate
from app.auth.user_service import (
    create_user,
    deactivate_user_admin,
    list_users_admin,
    update_user_admin,
)
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=list[UserListItem])
async def list_users(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> list[UserListItem]:
    """Liste les utilisateurs accessibles selon le rôle."""
    return await list_users_admin(session, current_user)


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def create_user_route(
    payload: UserCreate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> UserRead:
    """Crée un nouvel utilisateur (ADMIN ou SUPER_ADMIN)."""
    user = await create_user(session, current_user, payload)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="user.create",
        target_type="user",
        target_id=user.id,
        details=f"email={user.email}, role={user.role}, organization_id={user.organization_id}",
    )
    await session.commit()
    return UserRead.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserRead)
async def update_user(
    user_id: UUID,
    payload: UserUpdate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> UserRead:
    """Met à jour le rôle, l'organisation ou le statut d'un utilisateur."""
    target = await update_user_admin(session, current_user, user_id, payload)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="user.update",
        target_type="user",
        target_id=target.id,
        details=f"role={target.role}, is_active={target.is_active}, organization_id={target.organization_id}",
    )
    await session.commit()
    return UserRead.model_validate(target)


@router.post("/users/{user_id}/deactivate", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_user(
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> None:
    """Désactive un utilisateur (soft delete)."""
    target = await deactivate_user_admin(session, current_user, user_id)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="user.deactivate",
        target_type="user",
        target_id=target.id,
        details="Compte désactivé par un administrateur.",
    )
    await session.commit()
