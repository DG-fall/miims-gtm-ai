from typing import Protocol
from uuid import UUID

from app.db.models.project import Project


class ProjectRepository(Protocol):
    async def add(self, project: Project) -> Project: ...

    async def get_by_id(self, project_id: UUID) -> Project | None: ...

    async def list_for_owner(self, owner_id: UUID) -> list[Project]: ...

    async def delete(self, project: Project) -> None: ...
