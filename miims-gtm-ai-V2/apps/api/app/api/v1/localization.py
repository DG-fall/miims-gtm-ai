"""API v1 — Localization (Lot T8).

Endpoints pour traduire les assets GTM dans d'autres langues.
"""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.db.models.asset import Asset
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session
from app.localization.schemas import LocalizationStatus, TranslateRequest
from app.localization.translate_asset import translate_asset_content

router = APIRouter(prefix="/projects", tags=["localization"])


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    asset_type: str
    title: str
    content: str | None = None
    language: str
    status: str


@router.post("/{project_id}/localization/translate", response_model=list[AssetRead])
async def translate_assets(
    project_id: UUID,
    payload: TranslateRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[AssetRead]:
    """Traduit les assets du projet vers la langue cible.

    Si asset_ids est fourni, traduit uniquement ces assets. Sinon, traduit
    tous les assets du projet. Les assets traduits sont créés en tant que
    nouveaux enregistrements avec la langue cible.
    """
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    query = select(Asset).where(Asset.project_id == project_id)
    if payload.asset_ids:
        query = query.where(Asset.id.in_([UUID(a) for a in payload.asset_ids]))
    result = await session.execute(query)
    assets = list(result.scalars().all())
    if not assets:
        return []

    created: list[Asset] = []
    for asset in assets:
        translated_content = await translate_asset_content(asset.content or "", payload.target_language)
        translated_title = await translate_asset_content(asset.title, payload.target_language)
        new_asset = Asset(
            project_id=project_id,
            asset_type=asset.asset_type,
            title=translated_title,
            content=translated_content,
            language=payload.target_language,
            status="draft",
        )
        session.add(new_asset)
        created.append(new_asset)
    await session.commit()
    for a in created:
        await session.refresh(a)
    return [AssetRead.model_validate(a) for a in created]


@router.get("/{project_id}/localization/status", response_model=LocalizationStatus)
async def get_localization_status(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> LocalizationStatus:
    """Retourne le statut de localisation des assets du projet."""
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    result = await session.execute(select(Asset).where(Asset.project_id == project_id))
    assets = list(result.scalars().all())
    languages = sorted({a.language for a in assets})
    return LocalizationStatus(
        project_id=str(project_id),
        total_assets=len(assets),
        translated=len([a for a in assets if a.language != "fr"]),
        languages=languages,
    )
