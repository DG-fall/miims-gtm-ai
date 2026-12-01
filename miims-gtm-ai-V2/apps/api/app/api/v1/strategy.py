"""API v1 — Strategy routes (Lot T4)."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.common.enums import ProjectStatus
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.db.models.strategy import Strategy
from app.db.models.user import User
from app.db.session import get_db_session
from app.strategy.generate_strategy import generate_strategy_from_knowledge
from app.strategy.schemas import StrategyRead, StrategyApprovalRequest

router = APIRouter(prefix="/projects", tags=["strategy"])


class StrategyGenerateRequest(BaseModel):
    model: str | None = None
    prompt: str | None = None


async def _get_project_or_404(project_id: UUID, user: User, session: AsyncSession) -> Project:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return project


@router.post("/{project_id}/strategy/generate", response_model=StrategyRead, status_code=status.HTTP_201_CREATED)
async def generate_strategy(
    project_id: UUID,
    payload: StrategyGenerateRequest | None = None,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> StrategyRead:
    project = await _get_project_or_404(project_id, user, session)
    requested_model = payload.model if payload else None
    requested_prompt = payload.prompt if payload else None
    # Check if draft exists
    existing = await session.execute(select(Strategy).where(Strategy.project_id == project_id, Strategy.status == "draft"))
    draft = existing.scalar_one_or_none()
    if draft:
        return StrategyRead.model_validate(draft)
    # Count existing versions
    count_res = await session.execute(select(Strategy).where(Strategy.project_id == project_id))
    count = len(count_res.scalars().all())

    # Récupère les Knowledge Items du projet pour le contexte
    ki_result = await session.execute(
        select(KnowledgeItem).where(KnowledgeItem.project_id == project_id)
    )
    knowledge_items = list(ki_result.scalars().all())

    try:
        generated = await generate_strategy_from_knowledge(project, knowledge_items, model=requested_model, prompt=requested_prompt)
    except (AIProviderNotConfigured, AIProviderError):
        # Fallback : stratégie déterministe basée sur les champs projet
        product = project.product_service or project.name
        target = project.target_customer or project.target_market or "votre marché cible"
        objective = project.objective or "accroître la part de marché"
        generated = None
        fallback = Strategy(
            project_id=project_id,
            version=count + 1,
            status="draft",
            value_proposition=f"{product} permet à {target} de {objective} grâce à une approche innovante et différenciée.",
            icp=f"Profil client idéal : {target}. Secteur : {project.target_market or 'B2B/B2C'}.",
            key_messages=f"1. {product} simplifie {objective}.\n2. ROI mesurable.\n3. Intégration facile.",
            pain_points="1. Processus manuels chronophages\n2. Manque de données fiables\n3. Solutions trop complexes",
            benefits="1. Gain de temps\n2. Visibilité accrue\n3. Meilleure conversion",
            objections="Q: Prix trop élevé ?\nR: ROI prouvé.\nQ: Trop complexe ?\nR: Onboarding rapide.",
            cta=f"Démarrez votre essai gratuit de {product}.",
        )
        session.add(fallback)
        await session.commit()
        await session.refresh(fallback)
        return StrategyRead.model_validate(fallback)

    strategy = Strategy(
        project_id=project_id,
        version=count + 1,
        status="draft",
        value_proposition=generated.value_proposition,
        icp=generated.icp,
        pain_points=generated.pain_points,
        benefits=generated.benefits,
        key_messages=generated.key_messages,
        objections=generated.objections,
        cta=generated.cta,
    )
    session.add(strategy)
    await session.commit()
    await session.refresh(strategy)
    return StrategyRead.model_validate(strategy)


@router.get("/{project_id}/strategy", response_model=list[StrategyRead])
async def list_strategies(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[StrategyRead]:
    await _get_project_or_404(project_id, user, session)
    result = await session.execute(select(Strategy).where(Strategy.project_id == project_id).order_by(Strategy.version.desc()))
    strategies = result.scalars().all()
    return [StrategyRead.model_validate(s) for s in strategies]


@router.get("/{project_id}/strategy/latest", response_model=StrategyRead)
async def get_latest_strategy(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> StrategyRead:
    await _get_project_or_404(project_id, user, session)
    result = await session.execute(select(Strategy).where(Strategy.project_id == project_id).order_by(Strategy.version.desc()))
    strategy = result.scalars().first()
    if not strategy:
        raise HTTPException(status_code=404, detail="Aucune stratégie générée.")
    return StrategyRead.model_validate(strategy)


@router.post("/{project_id}/strategy/{strategy_id}/approve", response_model=StrategyRead)
async def approve_strategy(
    project_id: UUID,
    strategy_id: UUID,
    payload: StrategyApprovalRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> StrategyRead:
    await _get_project_or_404(project_id, user, session)
    result = await session.execute(select(Strategy).where(Strategy.id == strategy_id, Strategy.project_id == project_id))
    strategy = result.scalar_one_or_none()
    if not strategy:
        raise HTTPException(status_code=404, detail="Stratégie introuvable.")
    if payload.action == "approve":
        strategy.status = "approved"
        strategy.approved_by = user.email
        strategy.rejection_reason = None
        # Met à jour le statut du projet
        result_proj = await session.execute(select(Project).where(Project.id == project_id))
        project = result_proj.scalar_one_or_none()
        if project:
            project.status = ProjectStatus.APPROVED
    elif payload.action == "reject":
        strategy.status = "draft"
        strategy.rejection_reason = payload.rejection_reason
    else:
        raise HTTPException(status_code=400, detail="Action invalide. Utilisez 'approve' ou 'reject'.")
    await session.commit()
    await session.refresh(strategy)
    return StrategyRead.model_validate(strategy)
