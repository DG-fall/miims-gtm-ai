"""Service Organisation : CRUD et affectation d'utilisateurs/projets."""
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import ensure_admin_cannot_manage_super_admin
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import (
    OrganizationCreate,
    OrganizationRead,
    OrganizationListItem,
    OrganizationUpdate,
    UserListItem,
    UserUpdate,
)
from app.auth.user_service import list_users_admin, update_user_admin, deactivate_user_admin
from app.common.errors import OrganizationAccessDenied, UserNotFound
from app.db.models.audit_event import AuditEvent
from app.db.models.organization import Organization
from app.db.models.user import User
from app.common.enums import UserRole


async def list_organizations(
    session: AsyncSession, current_user: User
) -> list[OrganizationListItem]:
    """Liste les organisations accessibles selon le rôle."""
    repo = SqlUserRepository(session)

    if str(current_user.role) == UserRole.SUPER_ADMIN.value:
        result = await session.execute(select(Organization).order_by(Organization.created_at.desc()))
        orgs = result.scalars().all()
    elif str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id is None:
            return []
        result = await session.execute(
            select(Organization).where(Organization.id == current_user.organization_id)
        )
        orgs = result.scalars().all()
    else:
        return []

    items: list[OrganizationListItem] = []
    for org in orgs:
        # Compter les utilisateurs et projets de l'organisation
        user_count = await session.execute(
            select(func.count(User.id)).where(User.organization_id == org.id)
        )
        uc = user_count.scalar() or 0
        # Compter les projets (si la colonne existe)
        try:
            from app.db.models.project import Project
            pc_result = await session.execute(
                select(func.count(Project.id)).where(Project.organization_id == org.id)
            )
            pc = pc_result.scalar() or 0
        except Exception:
            pc = 0

        items.append(
            OrganizationListItem(
                id=org.id,
                name=org.name,
                slug=org.slug,
                description=org.description,
                is_active=org.is_active,
                user_count=uc,
                project_count=pc,
                created_at=org.created_at,
            )
        )
    return items


async def get_organization(
    session: AsyncSession, current_user: User, org_id: UUID
) -> OrganizationRead | None:
    """Récupère une organisation si l'utilisateur y a accès."""
    repo = SqlUserRepository(session)
    org = await session.get(Organization, org_id)
    if org is None:
        return None

    # Vérifier l'accès
    if str(current_user.role) == UserRole.SUPER_ADMIN.value:
        pass  # accès global
    elif str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id != org.id:
            raise OrganizationAccessDenied()
    else:
        raise OrganizationAccessDenied()

    return OrganizationRead.model_validate(org)


async def create_organization(
    session: AsyncSession, current_user: User, payload: OrganizationCreate
) -> OrganizationRead:
    """Crée une nouvelle organisation (SUPER_ADMIN uniquement)."""
    # Seul SUPER_ADMIN peut créer des organisations
    if str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied("Seul un SUPER_ADMIN peut créer une organisation.")

    # Vérifier l'unicité du slug
    existing = await session.execute(
        select(Organization).where(Organization.slug == payload.slug)
    )
    if existing.scalar_one_or_none() is not None:
        from app.common.errors import DomainError
        raise DomainError(message=f"Le slug '{payload.slug}' est déjà utilisé.")

    org = Organization(
        name=payload.name,
        slug=payload.slug,
        description=payload.description,
        is_active=payload.is_active,
    )
    session.add(org)
    await session.flush()
    await session.refresh(org)

    # Log d'audit
    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="organization.create",
            target_type="organization",
            target_id=org.id,
            details=f"name={org.name}, slug={org.slug}",
        )
    )
    await session.commit()
    return OrganizationRead.model_validate(org)


async def update_organization(
    session: AsyncSession, current_user: User, org_id: UUID, payload: OrganizationUpdate
) -> OrganizationRead:
    """Met à jour une organisation."""
    repo = SqlUserRepository(session)
    org = await session.get(Organization, org_id)
    if org is None:
        raise UserNotFound()

    # Vérifier l'accès
    if str(current_user.role) == UserRole.SUPER_ADMIN.value:
        pass
    elif str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id != org.id:
            raise OrganizationAccessDenied()
    else:
        raise OrganizationAccessDenied()

    changes = payload.model_dump(exclude_unset=True)
    if "slug" in changes and changes["slug"] != org.slug:
        existing = await session.execute(
            select(Organization).where(Organization.slug == changes["slug"])
        )
        if existing.scalar_one_or_none() is not None:
            from app.common.errors import DomainError
            raise DomainError(message=f"Le slug '{changes['slug']}' est déjà utilisé.")

    for field, value in changes.items():
        setattr(org, field, value)

    await session.flush()
    await session.refresh(org)

    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="organization.update",
            target_type="organization",
            target_id=org.id,
            details=str(changes),
        )
    )
    await session.commit()
    return OrganizationRead.model_validate(org)


async def delete_organization(
    session: AsyncSession, current_user: User, org_id: UUID
) -> None:
    """Supprime une organisation (SUPER_ADMIN uniquement)."""
    if str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied("Seul un SUPER_ADMIN peut supprimer une organisation.")

    org = await session.get(Organization, org_id)
    if org is None:
        raise UserNotFound()

    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="organization.delete",
            target_type="organization",
            target_id=org.id,
            details=f"name={org.name}",
        )
    )
    await session.delete(org)
    await session.commit()


async def assign_user_to_organization(
    session: AsyncSession, current_user: User, user_id: UUID, org_id: UUID
) -> UserListItem:
    """Affecte un utilisateur à une organisation."""
    user_repo = SqlUserRepository(session)
    target = await user_repo.get_by_id(user_id)
    if target is None:
        raise UserNotFound()

    org = await session.get(Organization, org_id)
    if org is None:
        raise UserNotFound("Organisation introuvable.")

    # Règles d'isolation
    if str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id != org.id:
            raise OrganizationAccessDenied()
    elif str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied()

    target.organization_id = org.id
    await user_repo.update(target)

    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="user.assign_organization",
            target_type="user",
            target_id=target.id,
            details=f"organization_id={org.id}",
        )
    )
    await session.commit()

    return UserListItem.model_validate(target)


async def remove_user_from_organization(
    session: AsyncSession, current_user: User, user_id: UUID
) -> UserListItem:
    """Retire un utilisateur de son organisation (met organization_id à None)."""
    user_repo = SqlUserRepository(session)
    target = await user_repo.get_by_id(user_id)
    if target is None:
        raise UserNotFound()

    if str(target.id) == str(current_user.id):
        from app.auth.dependencies import CannotModifyOwnRole
        raise CannotModifyOwnRole()

    if str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id != target.organization_id:
            raise OrganizationAccessDenied()
    elif str(current_user.role) != UserRole.SUPER_ADMIN.value:
        raise OrganizationAccessDenied()

    target.organization_id = None
    await user_repo.update(target)

    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="user.remove_organization",
            target_type="user",
            target_id=target.id,
            details="Retiré de l'organisation",
        )
    )
    await session.commit()

    return UserListItem.model_validate(target)
