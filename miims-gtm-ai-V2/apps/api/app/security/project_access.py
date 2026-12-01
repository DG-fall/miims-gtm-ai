from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ProjectAccessDenied, ProjectNotFound
from app.db.models.project import Project
from app.projects.repository_sql import SqlProjectRepository


async def require_owned_project(
    session: AsyncSession,
    project_id: UUID,
    owner_id: UUID,
) -> Project:
    project = await SqlProjectRepository(session).get_by_id(project_id)
    if project is None:
        raise ProjectNotFound()
    if project.owner_id != owner_id:
        raise ProjectAccessDenied()
    return project
