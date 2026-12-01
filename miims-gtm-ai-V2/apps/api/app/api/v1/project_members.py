"""Routes de gestion des membres de projet."""
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.audit_service import log_audit_event
from app.auth.current_user import get_current_user
from app.auth.dependencies import require_admin, require_super_admin
from app.db.models.user import User
from app.db.session import get_db_session
from app.projects.project_member_service import (
    add_project_member,
    list_project_members,
    remove_project_member,
)
from app.projects.schemas import ProjectMemberCreate, ProjectMemberRead, ProjectMemberUpdate

router = APIRouter(prefix="/projects", tags=["project-members"])


@router.get("/{project_id}/members", response_model=list[ProjectMemberRead])
async def list_members(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[ProjectMemberRead]:
    members = await list_project_members(session, project_id, current_user)
    # Enrichir avec les infos utilisateur
    result = []
    for m in members:
        result.append(
            ProjectMemberRead(
                id=m.id,
                project_id=m.project_id,
                user_id=m.user_id,
                role=m.role,
                created_at=m.created_at,
                updated_at=m.updated_at,
                user_email=m.user.email if m.user else None,
                user_role=m.user.role.value if m.user else None,
            )
        )
    return result


@router.post("/{project_id}/members", response_model=ProjectMemberRead, status_code=status.HTTP_201_CREATED)
async def add_member(
    project_id: UUID,
    payload: ProjectMemberCreate,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> ProjectMemberRead:
    member = await add_project_member(session, current_user, project_id, payload.user_id, payload.role)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="project.member.add",
        target_type="user",
        target_id=payload.user_id,
        details=f"project_id={project_id}, role={payload.role}",
    )
    await session.commit()
    return ProjectMemberRead(
        id=member.id,
        project_id=member.project_id,
        user_id=member.user_id,
        role=member.role,
        created_at=member.created_at,
        updated_at=member.updated_at,
    )


@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    project_id: UUID,
    user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> None:
    await remove_project_member(session, current_user, project_id, user_id)
    await log_audit_event(
        session,
        actor_id=current_user.id,
        action="project.member.remove",
        target_type="user",
        target_id=user_id,
        details=f"project_id={project_id}",
    )
    await session.commit()
