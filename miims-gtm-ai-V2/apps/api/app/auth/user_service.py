"""Service utilisateur pour l'administration RBAC."""
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import (
    ensure_admin_cannot_manage_super_admin,
    ensure_not_self,
    ensure_organization_isolation,
)
from app.auth.passwords import hash_password
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import UserCreate, UserListItem, UserRead, UserUpdate, UserProjectSummary, UserActivityItem
from app.common.errors import (
    AdminCannotManageSuperAdmin,
    DomainError,
    OrganizationAccessDenied,
    UserNotFound,
)
from app.db.models.audit_event import AuditEvent
from app.db.models.organization import Organization
from app.db.models.project import Project
from app.db.models.project_member import ProjectMember
from app.db.models.user import User
from app.common.enums import UserRole


async def create_user(
    session: AsyncSession,
    current_user: User,
    payload: UserCreate,
) -> User:
    """Crée un nouvel utilisateur.

    Règles :
    - SUPER_ADMIN peut créer n'importe quel rôle (USER, ADMIN, SUPER_ADMIN)
      et affecter n'importe quelle organisation_id (ou None).
    - ADMIN ne peut créer que des USER ou ADMIN (jamais SUPER_ADMIN),
      et doit les affecter à sa propre organisation.
    """
    # Règle : ADMIN ne peut pas créer un SUPER_ADMIN
    if str(current_user.role) == UserRole.ADMIN.value:
        if payload.role == UserRole.SUPER_ADMIN.value:
            raise AdminCannotManageSuperAdmin()
        # ADMIN doit affecter l'utilisateur à sa propre organisation
        if payload.organization_id is None:
            payload.organization_id = current_user.organization_id
        if str(payload.organization_id) != str(current_user.organization_id):
            raise OrganizationAccessDenied(
                "Un ADMIN ne peut créer des utilisateurs que dans sa propre organisation."
            )

    # Vérifier que l'email n'existe pas déjà
    repository = SqlUserRepository(session)
    existing = await repository.get_by_email(payload.email)
    if existing is not None:
        from app.common.errors import DomainError
        raise DomainError(message=f"L'email '{payload.email}' est déjà utilisé.")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        organization_id=payload.organization_id,
        is_active=payload.is_active,
    )
    session.add(user)
    await session.flush()
    await session.refresh(user)

    # Log d'audit
    session.add(
        AuditEvent(
            actor_id=current_user.id,
            action="user.create",
            target_type="user",
            target_id=user.id,
            details=f"email={user.email}, role={user.role}, organization_id={user.organization_id}",
        )
    )
    await session.commit()
    return user


async def list_users_admin(
    session: AsyncSession, current_user: User
) -> list[UserListItem]:
    """Liste tous les utilisateurs (SUPER_ADMIN) ou ceux de l'organisation (ADMIN),
    enrichis avec leur activité (nombre de projets, dernière action)."""
    repository = SqlUserRepository(session)
    if str(current_user.role) == UserRole.SUPER_ADMIN.value:
        users = await repository.list_all()
    elif str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id is None:
            return []
        users = await repository.list_by_organization(current_user.organization_id)
    else:
        return []

    user_ids = [u.id for u in users]

    # Nombre de projets par utilisateur (owner + membre)
    project_counts: dict[UUID, int] = {}
    if user_ids:
        result = await session.execute(
            select(Project.owner_id, func.count(Project.id))
            .where(Project.owner_id.in_(user_ids))
            .group_by(Project.owner_id)
        )
        for owner_id, cnt in result.all():
            project_counts[owner_id] = cnt
        result = await session.execute(
            select(ProjectMember.user_id, func.count(ProjectMember.id))
            .where(ProjectMember.user_id.in_(user_ids))
            .group_by(ProjectMember.user_id)
        )
        for user_id, cnt in result.all():
            project_counts[user_id] = project_counts.get(user_id, 0) + cnt

    # Dernière activité par utilisateur (audit events)
    last_activity: dict[UUID, str] = {}
    if user_ids:
        result = await session.execute(
            select(AuditEvent.actor_id, func.max(AuditEvent.created_at))
            .where(AuditEvent.actor_id.in_(user_ids))
            .group_by(AuditEvent.actor_id)
        )
        for actor_id, max_dt in result.all():
            last_activity[actor_id] = max_dt.isoformat() if max_dt else None

    items: list[UserListItem] = []
    for u in users:
        # Lookup organization name
        org_name = None
        if u.organization_id is not None:
            org_result = await session.get(Organization, u.organization_id)
            if org_result is not None:
                org_name = org_result.name
        items.append(
            UserListItem(
                id=u.id,
                email=u.email,
                role=u.role,
                organization_id=u.organization_id,
                organization_name=org_name,
                is_active=u.is_active,
                created_at=u.created_at.isoformat() if u.created_at else "",
                project_count=project_counts.get(u.id, 0),
                last_activity_at=last_activity.get(u.id),
            )
        )
    return items


async def update_user_admin(
    session: AsyncSession,
    current_user: User,
    target_user_id: UUID,
    payload: UserUpdate,
) -> User:
    """Met à jour le rôle / organisation / is_active d'un utilisateur."""
    repository = SqlUserRepository(session)
    target = await repository.get_by_id(target_user_id)
    if target is None:
        raise UserNotFound()

    # Règle : aucun utilisateur ne modifie son propre rôle
    ensure_not_self(target_user_id, current_user)

    # Règle : ADMIN ne peut pas gérer un SUPER_ADMIN (quel que soit le nouveau rôle)
    if str(current_user.role) == UserRole.ADMIN.value and str(target.role) == UserRole.SUPER_ADMIN.value:
        raise AdminCannotManageSuperAdmin()

    # Règle : ADMIN ne peut pas promouvoir un utilisateur en SUPER_ADMIN
    if payload.role is not None:
        ensure_admin_cannot_manage_super_admin(str(payload.role), current_user)

    # Règle : isolation par organisation (basée sur la CIBLE, pas le payload)
    ensure_organization_isolation(target.organization_id, current_user)

    # Appliquer les modifications
    if payload.role is not None:
        target.role = payload.role
    if payload.organization_id is not None:
        target.organization_id = payload.organization_id
    if payload.is_active is not None:
        target.is_active = payload.is_active

    return await repository.update(target)


async def deactivate_user_admin(
    session: AsyncSession,
    current_user: User,
    target_user_id: UUID,
) -> User:
    """Désactive un utilisateur (passe is_active à False)."""
    repository = SqlUserRepository(session)
    target = await repository.get_by_id(target_user_id)
    if target is None:
        raise UserNotFound()
    ensure_not_self(target_user_id, current_user)
    ensure_organization_isolation(target.organization_id, current_user)

    return await repository.deactivate(target)


async def get_user_detail(
    session: AsyncSession, user_id: UUID, current_user: User
) -> dict:
    """Retourne les détails complets d'un utilisateur (projects, activity)."""
    repository = SqlUserRepository(session)
    user = await repository.get_by_id(user_id)
    if user is None:
        raise UserNotFound()
    ensure_organization_isolation(user.organization_id, current_user)

    # Projets où user est owner
    proj_result = await session.execute(
        select(Project)
        .where(Project.owner_id == user_id)
        .order_by(Project.created_at.desc())
    )
    projects = proj_result.scalars().all()

    # Recent activity (audit events where this user is actor)
    activity_result = await session.execute(
        select(AuditEvent)
        .where(AuditEvent.actor_id == user_id)
        .order_by(AuditEvent.created_at.desc())
        .limit(5)
    )
    activities = activity_result.scalars().all()

    project_summaries = [
        UserProjectSummary(
            id=p.id,
            name=p.name,
            status=str(p.status),
            privacy_level=str(p.privacy_level),
            created_at=p.created_at.isoformat() if p.created_at else "",
        )
        for p in projects
    ]

    activity_items = [
        UserActivityItem(
            action=a.action,
            target_type=a.target_type,
            details=a.details,
            created_at=a.created_at.isoformat() if a.created_at else None,
        )
        for a in activities
    ]

    # Organization name
    org_name = None
    if user.organization_id is not None:
        org_result = await session.get(Organization, user.organization_id)
        if org_result is not None:
            org_name = org_result.name

    return {
        "id": str(user.id),
        "email": user.email,
        "role": str(user.role),
        "organization_id": str(user.organization_id) if user.organization_id else None,
        "organization_name": org_name,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else "",
        "updated_at": user.updated_at.isoformat() if user.updated_at else "",
        "project_count": 0,  # could compute but kept simple
        "last_activity_at": None,  # could compute from activities
        "projects": project_summaries,
        "recent_activity": activity_items,
    }
