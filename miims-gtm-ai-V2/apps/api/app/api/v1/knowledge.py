"""API v1 — Knowledge routes (Lot T3)."""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session
from app.knowledge.schemas import KnowledgeItemRead

router = APIRouter(prefix="/projects", tags=["knowledge"])


@router.get("/{project_id}/knowledge", response_model=list[KnowledgeItemRead])
async def list_knowledge_items(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[KnowledgeItemRead]:
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    ki_result = await session.execute(
        select(KnowledgeItem)
        .where(KnowledgeItem.project_id == project_id)
        .order_by(KnowledgeItem.created_at.desc())
    )
    items = ki_result.scalars().all()
    return [KnowledgeItemRead.model_validate(i) for i in items]
