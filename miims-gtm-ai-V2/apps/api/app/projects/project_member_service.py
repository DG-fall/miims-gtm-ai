"""Service de gestion des membres de projet."""
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.dependencies import ensure_organization_isolation
from app.auth.repository_sql import SqlUserRepository
from app.common.errors import OrganizationAccessDenied, UserNotFound
from app.db.models.project import Project
from app.db.models.project_member import ProjectMember
from app.db.models.user import User
from app.common.enums import UserRole


async def list_project_members(
    session: AsyncSession, project_id: UUID, current_user: User
) -> list[ProjectMember]:
    """Liste les membres d'un projet (accès restreint au propriétaire ou membres de l'org)."""
    project = await session.get(Project, project_id)
    if project is None:
        raise UserNotFound("Projet introuvable.")

    # Vérifier l'isolation organisation
    await ensure_organization_isolation(project.organization_id, current_user)

    result = await session.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id)
        .options(selectinload(ProjectMember.user))
        .order_by(ProjectMember.created_at.desc())
    )
    return list(result.scalars().all())


async def add_project_member(
    session: AsyncSession,
    current_user: User,
    project_id: UUID,
    user_id: UUID,
    role: str = "member",
) -> ProjectMember:
    """Ajoute un utilisateur comme membre d'un projet."""
    project = await session.get(Project, project_id)
    if project is None:
        raise UserNotFound("Projet introuvable.")

    user = await session.get(User, user_id)
    if user is None:
        raise UserNotFound("Utilisateur introuvable.")

    # Isolation organisation : l'utilisateur cible doit appartenir à la même org que le projet
    if str(current_user.role) != UserRole.SUPER_ADMIN.value:
        if project.organization_id is None:
            raise OrganizationAccessDenied()
        if user.organization_id != project.organization_id:
            raise OrganizationAccessDenied("L'utilisateur n'appartient pas à l'organisation du projet.")
        if str(current_user.role) == UserRole.ADMIN.value:
            if current_user.organization_id != project.organization_id:
                raise OrganizationAccessDenied()

    # Vérifier qu'il n'est pas déjà membre
    existing = await session.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )
    if existing.scalar_one_or_none() is not None:
        from app.common.errors import DomainError
        raise DomainError("L'utilisateur est déjà membre de ce projet.")

    member = ProjectMember(
        project_id=project_id,
        user_id=user_id,
        role=role,
    )
    session.add(member)
    await session.flush()
    await session.refresh(member)
    return member


async def remove_project_member(
    session: AsyncSession,
    current_user: User,
    project_id: UUID,
    user_id: UUID,
) -> None:
    """Retire un utilisateur d'un projet."""
    project = await session.get(Project, project_id)
    if project is None:
        raise UserNotFound("Projet introuvable.")

    await ensure_organization_isolation(project.organization_id, current_user)

    result = await session.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )
    member = result.scalar_one_or_none()
    if member is None:
        raise UserNotFound("L'utilisateur n'est pas membre de ce projet.")

    await session.delete(member)
    await session.flush()
