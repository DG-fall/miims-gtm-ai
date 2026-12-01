"""API v1 — Review & Audit (Lot T6)."""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.db.models.project import Project
from app.db.models.document import Document
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.strategy import Strategy
from app.db.models.claim import Claim
from app.db.models.asset import Asset
from app.db.models.export import Export
from app.db.models.user import User
from app.db.session import get_db_session
from app.common.enums import ProjectStatus

router = APIRouter(prefix="/projects", tags=["review"])


class ApproveRequest(BaseModel):
    action: str = "approve"


class AuditReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_status: str | None
    documents_count: int
    knowledge_items_count: int
    strategy_status: str | None
    strategy_version: int | None
    claims_total: int
    claims_verified: int
    claims_disputed: int
    claims_unverified: int
    assets_count: int
    exports_count: int
    completeness_score: int
    readiness_status: str


@router.get("/{project_id}/audit", response_model=AuditReport)
async def get_audit_report(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> AuditReport:
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    project_row = result.scalar_one_or_none()
    if not project_row:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    project_status = project_row.status

    # Count docs
    docs_res = await session.execute(
        select(func.count()).select_from(Document).where(Document.project_id == project_id)
    )
    docs = docs_res.scalar_one()

    # Count knowledge items
    ki_res = await session.execute(
        select(func.count()).select_from(KnowledgeItem).where(KnowledgeItem.project_id == project_id)
    )
    ki = ki_res.scalar_one()

    # Latest Strategy
    strat_res = await session.execute(
        select(Strategy)
        .where(Strategy.project_id == project_id)
        .order_by(Strategy.version.desc())
    )
    strat = strat_res.scalars().first()

    # Claims
    claims_res = await session.execute(
        select(Claim).where(Claim.project_id == project_id)
    )
    claims_all = claims_res.scalars().all()
    claims_verified = sum(1 for c in claims_all if c.status == "verified")
    claims_disputed = sum(1 for c in claims_all if c.status == "disputed")
    claims_unverified = sum(1 for c in claims_all if c.status in ("unverified", "inferred"))

    # Assets
    assets_res = await session.execute(
        select(func.count()).select_from(Asset).where(Asset.project_id == project_id)
    )
    assets = assets_res.scalar_one()

    # Exports
    exports_res = await session.execute(
        select(func.count()).select_from(Export).where(Export.project_id == project_id)
    )
    exports = exports_res.scalar_one()

    # Completeness score
    score = 0
    if docs > 0:
        score += 20
    if ki > 0:
        score += 20
    if strat and strat.status == "approved":
        score += 25
    elif strat:
        score += 10
    if len(claims_all) > 0:
        score += 15
    if assets >= 6:
        score += 15
    if exports > 0:
        score += 5

    score = min(score, 100)

    if score >= 80:
        readiness = "ready"
    elif score >= 40:
        readiness = "in_progress"
    else:
        readiness = "needs_work"

    return AuditReport(
        project_status=project_status,
        documents_count=docs,
        knowledge_items_count=ki,
        strategy_status=strat.status if strat else None,
        strategy_version=strat.version if strat else None,
        claims_total=len(claims_all),
        claims_verified=claims_verified,
        claims_disputed=claims_disputed,
        claims_unverified=claims_unverified,
        assets_count=assets,
        exports_count=exports,
        completeness_score=score,
        readiness_status=readiness,
    )


@router.post("/{project_id}/approve", response_model=dict)
async def approve_project(
    project_id: UUID,
    payload: ApproveRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> dict:
    """Approve/validate the project pack (passes status to APPROVED)."""
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    if payload.action == "approve":
        project.status = ProjectStatus.APPROVED.value
    elif payload.action == "reject":
        project.status = ProjectStatus.DRAFT.value
    else:
        raise HTTPException(status_code=400, detail="Action invalide.")

    await session.commit()
    await session.refresh(project)

    return {"status": project.status, "message": f"Projet {payload.action}é avec succès."}
