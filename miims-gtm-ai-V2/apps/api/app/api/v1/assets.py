"""API v1 — GTM Assets (Lot T5)."""
from uuid import UUID
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Body, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.current_user import get_current_user
from app.content.generate_gtm_pack import generate_gtm_pack
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.content.generate_asset_ai import generate_asset_with_ai
from app.db.models.asset import Asset
from app.db.models.claim import Claim
from app.db.models.project import Project
from app.db.models.strategy import Strategy
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/projects", tags=["assets"])


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    asset_type: str
    title: str
    content: str | None = None
    language: str
    status: str
    created_at: datetime


@router.get("/{project_id}/assets", response_model=list[AssetRead])
async def list_assets(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[AssetRead]:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    result = await session.execute(select(Asset).where(Asset.project_id == project_id).order_by(Asset.created_at.asc()))
    return [AssetRead.model_validate(a) for a in result.scalars().all()]

class GenerateAssetsRequest(BaseModel):
    model: str | None = None
    prompt: str | None = None


@router.post("/{project_id}/assets/generate", response_model=list[AssetRead], status_code=status.HTTP_201_CREATED)
async def generate_assets(
    project_id: UUID,
    request: Optional[GenerateAssetsRequest] = Body(default=None),
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[AssetRead]:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    model = (request.model if request else None) or getattr(project, "ai_model", None)
    prompt = request.prompt if request else None

    # Supprime les anciens assets pour une régénération complète
    old_assets = await session.execute(select(Asset).where(Asset.project_id == project_id))
    for a in old_assets.scalars().all():
        await session.delete(a)
    await session.flush()

    # Récupère la stratégie et les claims pour alimenter les assets
    strat_res = await session.execute(
        select(Strategy).where(Strategy.project_id == project_id).order_by(Strategy.version.desc())
    )
    strategy = strat_res.scalars().first()

    claims_res = await session.execute(select(Claim).where(Claim.project_id == project_id))
    claims = list(claims_res.scalars().all())

    product = project.product_service or project.name
    target = project.target_customer or "vos prospects"

    # Définition des types d'actifs (mêmes que dans generate_gtm_pack)
    GTM_ASSET_TEMPLATES = [
        ("VALUE_PROPOSITION", "Proposition de valeur"),
        ("ONE_PAGER", "One-Pager Produit"),
        ("EMAIL", "E-mail de prospection"),
        ("PITCH_DECK", "Pitch Deck"),
        ("SOCIAL_POST", "Posts Réseaux Sociaux"),
        ("LANDING_PAGE", "Landing Page"),
    ]

    # Génère via le LLM si un modèle est disponible, sinon fallback déterministe
    assets_to_create: list[tuple[str, str, str]] = []
    try:
        from app.ai.registry import get_ai_gateway

        gateway = get_ai_gateway()
        if gateway._provider is not None:
            for asset_type, _title in GTM_ASSET_TEMPLATES:
                title, content = await generate_asset_with_ai(
                    project=project,
                    asset_type=asset_type,
                    model=model,
                    prompt=prompt,
                    strategy=strategy,
                    claims=claims,
                    gateway=gateway,
                )
                assets_to_create.append((asset_type, title, content))
        else:
            pack = generate_gtm_pack(product, target, strategy, claims)
            assets_to_create = pack
    except AIProviderNotConfigured:
        # Aucun provider configuré → fallback déterministe
        pack = generate_gtm_pack(product, target, strategy, claims)
        assets_to_create = pack

    created = []
    for asset_type, title, content in assets_to_create:
        a = Asset(project_id=project_id, asset_type=asset_type, title=title, content=content, language=project.primary_language or "fr")
        session.add(a)
        created.append(a)
    await session.commit()
    for a in created:
        await session.refresh(a)
    return [AssetRead.model_validate(a) for a in created]


class AssetUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    status: str | None = None


@router.patch("/{project_id}/assets/{asset_id}", response_model=AssetRead)
async def update_asset(
    project_id: UUID,
    asset_id: UUID,
    payload: AssetUpdate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> AssetRead:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    result = await session.execute(
        select(Asset).where(Asset.id == asset_id, Asset.project_id == project_id)
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset introuvable.")
    if payload.title is not None:
        asset.title = payload.title
    if payload.content is not None:
        asset.content = payload.content
    if payload.status is not None:
        asset.status = payload.status
    await session.commit()
    await session.refresh(asset)
    return AssetRead.model_validate(asset)


@router.delete("/{project_id}/assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    project_id: UUID,
    asset_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> None:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    result = await session.execute(
        select(Asset).where(Asset.id == asset_id, Asset.project_id == project_id)
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset introuvable.")
    await session.delete(asset)
    await session.commit()
