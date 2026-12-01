from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models.project import Project
from app.db.models.user import User
from app.projects.schemas import ProjectUpdate
from app.security.project_access import require_owned_project
from sqlalchemy import select


async def update_project(
    session: AsyncSession,
    owner: User,
    project_id: UUID,
    payload: ProjectUpdate,
) -> Project:
    project = await require_owned_project(session, project_id, owner.id)
    changes = payload.model_dump(exclude_unset=True)
    if "name" in changes and isinstance(changes["name"], str):
        changes["name"] = changes["name"].strip()
    for field, value in changes.items():
        setattr(project, field, value)
    await session.commit()

    # Re-querier avec organization_ref chargé pour éviter le lazy-loading hors session
    result = await session.execute(
        select(Project)
        .where(Project.id == project.id)
        .options(selectinload(Project.organization_ref))
    )
    project = result.scalar_one()
    return project
