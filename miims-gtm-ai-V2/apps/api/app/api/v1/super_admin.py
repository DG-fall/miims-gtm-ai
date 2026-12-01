"""Routes d'administration globale (SUPER_ADMIN uniquement).

Le SUPER_ADMIN a une portée sur toute la plateforme, sans restriction d'organisation.
"""
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.audit_service import log_audit_event
from app.auth.dependencies import require_super_admin
from app.auth.invitation_service import (
    accept_invitation,
    create_invitation,
    list_invitations,
    revoke_invitation,
)
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import (
    InvitationCreate,
    InvitationListItem,
    InvitationRead,
    UserCreate,
    UserListItem,
    UserRead,
    UserUpdate,
    UserDetailRead,
)
from app.auth.user_service import (
    create_user,
    deactivate_user_admin,
    list_users_admin,
    update_user_admin,
)
from app.db.models.project import Project
from app.db.models.user import User
from app.db.models.organization import Organization
from app.db.session import get_db_session
from app.projects.schemas import ProjectRead

router = APIRouter(prefix="/super-admin", tags=["super-admin"])


@router.get("/users", response_model=list[UserListItem])
async def list_all_users(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> list[UserListItem]:
    """Liste tous les utilisateurs de la plateforme."""
    users = await list_users_admin(session, current_user)
    return [UserListItem.model_validate(u) for u in users]


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def create_super_admin_user(
    payload: UserCreate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> UserRead:
    """Crée un nouvel utilisateur (SUPER_ADMIN uniquement, portée globale)."""
    user = await create_user(session, current_user, payload)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="super_admin.user.create",
        target_type="user",
        target_id=user.id,
        details=f"email={user.email}, role={user.role}, organization_id={user.organization_id}",
    )
    await session.commit()
    return UserRead.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserRead)
async def update_any_user(
    user_id: UUID,
    payload: UserUpdate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> UserRead:
    """Met à jour n'importe quel utilisateur (y compris SUPER_ADMIN)."""
    target = await update_user_admin(session, current_user, user_id, payload)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="super_admin.user.update",
        target_type="user",
        target_id=target.id,
        details=f"role={target.role}, is_active={target.is_active}, organization_id={target.organization_id}",
    )
    await session.commit()
    return UserRead.model_validate(target)


@router.post("/users/{user_id}/deactivate", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_any_user(
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> None:
    """Désactive n'importe quel utilisateur."""
    target = await deactivate_user_admin(session, current_user, user_id)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="super_admin.user.deactivate",
        target_type="user",
        target_id=target.id,
        details="Compte désactivé par un super administrateur.",
    )
    await session.commit()


@router.get("/users/{user_id}/detail", response_model=UserDetailRead)
async def get_user_detail_route(
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> UserDetailRead:
    """Détail complet d'un utilisateur (projets, activité récente)."""
    from app.auth.user_service import get_user_detail

    detail = await get_user_detail(session, user_id, current_user)
    await session.commit()
    return UserDetailRead(**detail)


@router.get("/invitations", response_model=list[InvitationListItem])
async def list_invitations_admin(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> list[InvitationListItem]:
    """Liste toutes les invitations en attente (SUPER_ADMIN uniquement)."""
    invitations = await list_invitations(session, current_user)
    items: list[InvitationListItem] = []
    for inv in invitations:
        items.append(
            InvitationListItem(
                id=inv.id,
                email=inv.email,
                organization_id=inv.organization_id,
                organization_name=None,
                role=inv.role,
                expires_at=inv.expires_at,
                accepted_at=inv.accepted_at,
                is_revoked=inv.is_revoked,
                created_at=inv.created_at,
                updated_at=inv.updated_at,
            )
        )
    return items


@router.post("/invitations", response_model=InvitationRead, status_code=status.HTTP_201_CREATED)
async def create_invitation_route(
    payload: InvitationCreate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> InvitationRead:
    """Crée une nouvelle invitation (SUPER_ADMIN uniquement)."""
    invitation = await create_invitation(
        session, current_user, payload.organization_id, payload.email, payload.role, payload.expires_in_days
    )
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="super_admin.invitation.create",
        target_type="invitation",
        target_id=invitation.id,
        details=f"email={invitation.email}, organization_id={invitation.organization_id}",
    )
    await session.commit()
    return InvitationRead.model_validate(invitation)


@router.delete("/invitations/{invitation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_invitation_route(
    invitation_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> None:
    """Révoque une invitation."""
    invitation = await revoke_invitation(session, current_user, invitation_id)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="super_admin.invitation.revoke",
        target_type="invitation",
        target_id=invitation.id,
        details="Invitation révoquée par super administrateur.",
    )
    await session.commit()




@router.get("/projects", response_model=list[ProjectRead])
async def list_all_projects(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> list[ProjectRead]:
    """Liste tous les projets de la plateforme (SUPER_ADMIN uniquement)."""
    result = await session.execute(select(Project).order_by(Project.created_at.desc()))
    projects = result.scalars().all()
    return [ProjectRead.model_validate(p) for p in projects]




