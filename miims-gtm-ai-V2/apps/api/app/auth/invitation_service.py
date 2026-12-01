"""Service d'invitations d'utilisateurs vers une organisation (SUPER_ADMIN)."""
from uuid import UUID
from datetime import datetime, timezone, timedelta
import secrets

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.invitation import Invitation
from app.db.models.organization import Organization
from app.db.models.user import User
from app.common.errors import DomainError, OrganizationAccessDenied, UserNotFound
from app.common.enums import UserRole


async def create_invitation(
    session: AsyncSession,
    current_user: User,
    org_id: UUID,
    email: str,
    role: str = "USER",
    expires_in_days: int = 7,
) -> Invitation:
    """Crée une invitation (SUPER_ADMIN uniquement)."""
    if str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied("Seul un SUPER_ADMIN peut créer des invitations.")

    org = await session.get(Organization, org_id)
    if org is None:
        raise UserNotFound("Organisation introuvable.")

    # Révoker les invitations existantes en attente pour cet email/org
    existing = await session.execute(
        select(Invitation).where(
            Invitation.email == email,
            Invitation.organization_id == org_id,
            Invitation.accepted_at.is_(None),
            Invitation.is_revoked == False,  # noqa: E712
        )
    )
    for inv in existing.scalars().all():
        inv.is_revoked = True

    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)

    invitation = Invitation(
        email=email,
        organization_id=org_id,
        role=role,
        token=token,
        expires_at=expires_at,
    )
    session.add(invitation)
    await session.flush()
    await session.refresh(invitation)
    return invitation


async def list_invitations(
    session: AsyncSession, current_user: User
) -> list[Invitation]:
    """Liste les invitations (toutes pour SUPER_ADMIN, sienne pour ADMIN)."""
    query = select(Invitation).order_by(Invitation.created_at.desc())
    result = await session.execute(query)
    invitations = list(result.scalars().all())

    if str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id is None:
            return []
        invitations = [
            inv for inv in invitations if inv.organization_id == current_user.organization_id
        ]
    elif str(current_user.role) != UserRole.SUPER_ADMIN.value:
        return []
    return invitations


async def revoke_invitation(
    session: AsyncSession, current_user: User, invitation_id: UUID
) -> Invitation:
    """Révoque une invitation."""
    invitation = await session.get(Invitation, invitation_id)
    if invitation is None:
        raise UserNotFound("Invitation introuvable.")

    if str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id != invitation.organization_id:
            raise OrganizationAccessDenied()
    elif str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied()

    invitation.is_revoked = True
    await session.flush()
    await session.refresh(invitation)
    return invitation


async def accept_invitation(
    session: AsyncSession,
    token: str,
    user_id: UUID,
) -> Invitation:
    """Accepte une invitation (utilisateur)."""
    invitation = await session.get(Invitation, token)  # type: ignore[arg-type]
    if invitation is None:
        raise UserNotFound("Invitation introuvable.")
    if invitation.is_revoked:
        raise DomainError("Invitation révoquée.")
    now = datetime.now(timezone.utc)
    if invitation.expires_at and invitation.expires_at.tzinfo is None:
        invitation.expires_at = invitation.expires_at.replace(tzinfo=timezone.utc)
    if invitation.expires_at < now:
        invitation.is_revoked = True
        await session.flush()
        await session.refresh(invitation)
        raise DomainError("Invitation expirée.")
    invitation.accepted_at = now
    await session.flush()
    await session.refresh(invitation)
    return invitation
