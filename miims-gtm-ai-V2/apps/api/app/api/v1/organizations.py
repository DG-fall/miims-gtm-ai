"""Routes d'administration des Organisations.

- SUPER_ADMIN : CRUD complet sur toutes les organisations. Seul le SUPER_ADMIN peut en créer.
- ADMIN : peut gérer son organisation (si affectée), mais ne peut pas en créer.
"""
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.organization_service import (
    assign_user_to_organization,
    create_organization,
    delete_organization,
    get_organization,
    list_organizations,
    remove_user_from_organization,
    update_organization,
)
from app.auth.dependencies import require_admin, require_super_admin
from app.common.enums import UserRole
from app.auth.repository_sql import SqlUserRepository
from app.auth.schemas import (
    AuditLogItem,
    AuditLogList,
    OrganizationCreate,
    OrganizationListItem,
    OrganizationRead,
    OrganizationUpdate,
    UserListItem,
)
from app.projects.schemas import ProjectRead
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationListItem])
async def list_orgs(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> list[OrganizationListItem]:
    """Liste les organisations accessibles (toutes pour SUPER_ADMIN, sienne pour ADMIN)."""
    return await list_organizations(session, current_user)


@router.post("", response_model=OrganizationRead, status_code=status.HTTP_201_CREATED)
async def create_org(
    payload: OrganizationCreate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> OrganizationRead:
    """Crée une organisation (SUPER_ADMIN uniquement)."""
    # Defensive check: double-ensure ADMIN cannot create orgs
    if current_user.role != UserRole.SUPER_ADMIN.value:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Seul SUPER_ADMIN peut créer une organisation.")
    return await create_organization(session, current_user, payload)


@router.get("/{org_id}", response_model=OrganizationRead)
async def get_org(
    org_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> OrganizationRead:
    """Récupère une organisation."""
    org = await get_organization(session, current_user, org_id)
    if org is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Organisation introuvable.")
    return org


@router.patch("/{org_id}", response_model=OrganizationRead)
async def update_org(
    org_id: UUID,
    payload: OrganizationUpdate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> OrganizationRead:
    """Met à jour une organisation."""
    return await update_organization(session, current_user, org_id, payload)


@router.delete("/{org_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_org(
    org_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> None:
    """Supprime une organisation (SUPER_ADMIN uniquement)."""
    await delete_organization(session, current_user, org_id)


@router.post("/{org_id}/users/{user_id}", response_model=UserListItem)
async def assign_user(
    org_id: UUID,
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> UserListItem:
    """Affecte un utilisateur à une organisation."""
    item = await assign_user_to_organization(session, current_user, user_id, org_id)
    return item


@router.delete("/users/{user_id}/organization", response_model=UserListItem)
async def remove_user_from_org(
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
) -> UserListItem:
    """Retire un utilisateur de son organisation (SUPER_ADMIN uniquement)."""
    item = await remove_user_from_organization(session, current_user, user_id)
    return item


@router.get("/{org_id}/members", response_model=list[UserListItem])
async def list_org_members(
    org_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> list[UserListItem]:
    """Liste les membres d'une organisation (ADMIN: seule la sienne; SUPER_ADMIN: toutes)."""
    from app.auth.repository_sql import SqlUserRepository
    from sqlalchemy import select, func

    from app.db.models.organization import Organization
    from app.db.models.project import Project
    from app.db.models.project_member import ProjectMember
    from app.common.errors import OrganizationAccessDenied

    org = await session.get(Organization, org_id)
    if org is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Organisation introuvable.")
    if str(current_user.role) == UserRole.ADMIN.value and current_user.organization_id != org_id:
        raise OrganizationAccessDenied()

    repo = SqlUserRepository(session)
    users = await repo.list_by_organization(org_id)
    user_ids = [u.id for u in users]
    project_counts: dict = {}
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
        for user_id_, cnt in result.all():
            project_counts[user_id_] = project_counts.get(user_id_, 0) + cnt

    items: list[UserListItem] = []
    for u in users:
        items.append(
            UserListItem(
                id=u.id,
                email=u.email,
                role=u.role,
                organization_id=u.organization_id,
                organization_name=org.name,
                is_active=u.is_active,
                created_at=u.created_at.isoformat() if u.created_at else "",
                project_count=project_counts.get(u.id, 0),
                last_activity_at=None,
            )
        )
    return items


@router.get("/{org_id}/projects", response_model=list[ProjectRead])
async def list_org_projects(
    org_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> list[ProjectRead]:
    """Liste les projets d'une organisation (ADMIN: seule la sienne; SUPER_ADMIN: toutes)."""
    from fastapi import HTTPException

    from app.common.errors import OrganizationAccessDenied
    from app.db.models.organization import Organization

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organisation introuvable.")
    if str(current_user.role) == UserRole.ADMIN.value and current_user.organization_id != org_id:
        raise OrganizationAccessDenied()

    result = await session.execute(
        select(Project).where(Project.organization_id == org_id).order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()
    return [ProjectRead.model_validate(p) for p in projects]


@router.get("/{org_id}/activity", response_model=list[AuditLogItem])
async def list_org_activity(
    org_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
    limit: int = 20,
) -> list[AuditLogItem]:
    """Activité récente liée à une organisation (projets, utilisateurs, events)."""
    from fastapi import HTTPException

    from app.common.errors import OrganizationAccessDenied
    from app.db.models.organization import Organization
    from app.auth.audit_log_service import list_audit_logs

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organisation introuvable.")
    if str(current_user.role) == UserRole.ADMIN.value and current_user.organization_id != org_id:
        raise OrganizationAccessDenied()

    # Récupérer les IDs des utilisateurs de cette org
    repo = SqlUserRepository(session)
    users = await repo.list_by_organization(org_id)
    user_ids = {str(u.id) for u in users}

    # Audit events where actor is in this org OR target is a project in this org
    # We'll approximate by filtering actor_id in user_ids (most activity comes from users)
    all_events = await list_audit_logs(
        session, page=1, page_size=limit, actor_email=None, date_from=None, date_to=None
    )
    # Filter to only those where actor is in org or target_type mentions org
    filtered = []
    for item in all_events.items:
        if item.actor_email in {u.email for u in users}:
            filtered.append(item)
        elif item.target_type == "organization" and str(item.target_id) == str(org_id):
            filtered.append(item)
        elif item.target_type == "user" and str(item.target_id) in user_ids:
            filtered.append(item)
        elif item.target_type == "project":
            # check if project belongs to org
            pass  # simplification: skip projects for now
    # Reconstruct AuditLogList and return items
    from app.auth.schemas import AuditLogList
    # Return just the items (limit applied)
    result = AuditLogList(
        items=filtered[:limit],
        total=len(filtered),
        page=1,
        page_size=limit,
        pages=1,
    )
    # Return the items only for this endpoint
    return result.items
