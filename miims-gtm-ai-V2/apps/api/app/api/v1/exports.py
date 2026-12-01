"""API v1 — Exports & Téléchargements (Lot T6)."""
from uuid import UUID
from datetime import datetime
from pathlib import Path
import json

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.db.models.export import Export
from app.db.models.project import Project
from app.db.models.strategy import Strategy
from app.db.models.asset import Asset
from app.db.models.user import User
from app.db.session import get_db_session

# Import optionnel pour génération de vrais PDF/PPTX
try:
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet
    _HAS_REPORTLAB = True
except ImportError:
    _HAS_REPORTLAB = False

try:
    from pptx import Presentation
    from pptx.util import Inches
    _HAS_PPTX = True
except ImportError:
    _HAS_PPTX = False

router = APIRouter(prefix="/projects", tags=["exports"])

EXPORT_DIR = Path("./data/exports")


class ExportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    format: str
    filename: str
    size_bytes: int
    status: str
    created_at: datetime


class ExportRequest(BaseModel):
    format: str  # docx | pdf | pptx | json | txt


async def _get_project(project_id: UUID, user: User, session: AsyncSession) -> Project:
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return p


def _build_content(project: Project, strategy: Strategy | None, assets: list) -> str:
    lines = [
        f"# {project.name} — Pack GTM",
        f"Organisation : {project.organization or 'N/A'}",
        f"Produit/Service : {project.product_service or 'N/A'}",
        f"Objectif : {project.objective or 'N/A'}",
        f"Marché cible : {project.target_market or 'N/A'}",
        "",
    ]
    if strategy:
        lines += [
            "## Proposition de Valeur",
            strategy.value_proposition or "",
            "",
            "## Profil Client Idéal (ICP)",
            strategy.icp or "",
            "",
            "## Messages Clés",
            strategy.key_messages or "",
            "",
            "## Points de Douleur",
            strategy.pain_points or "",
            "",
            "## Bénéfices",
            strategy.benefits or "",
            "",
            "## Objections & Réponses",
            strategy.objections or "",
            "",
            "## Call-to-Action",
            strategy.cta or "",
            "",
        ]
    for asset in assets:
        lines += [f"## {asset.title}", asset.content or "", ""]
    return "\n".join(lines)


@router.post("/{project_id}/exports", response_model=ExportRead, status_code=status.HTTP_201_CREATED)
async def create_export(
    project_id: UUID,
    payload: ExportRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> ExportRead:
    project = await _get_project(project_id, user, session)
    fmt = payload.format.lower()
    if fmt not in ("docx", "pdf", "pptx", "json", "txt"):
        raise HTTPException(status_code=400, detail="Format non supporté.")

    # Get strategy
    strat_result = await session.execute(
        select(Strategy)
        .where(Strategy.project_id == project_id)
        .order_by(Strategy.version.desc())
    )
    strategy = strat_result.scalars().first()

    # Get assets
    assets_result = await session.execute(
        select(Asset).where(Asset.project_id == project_id)
    )
    assets = assets_result.scalars().all()

    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    proj_dir = EXPORT_DIR / str(project_id)
    proj_dir.mkdir(parents=True, exist_ok=True)

    content = _build_content(project, strategy, assets)
    clean_name = "".join(c for c in project.name if c.isalnum() or c in ("-", "_")).strip() or "Project"
    filename = f"{clean_name}_GTM_Pack.{fmt}"
    dest = proj_dir / filename

    if fmt == "txt":
        dest.write_text(content, encoding="utf-8")
    elif fmt == "json":
        data = {
            "project": {
                "name": project.name,
                "organization": project.organization,
                "product_service": project.product_service,
                "objective": project.objective,
                "target_market": project.target_market,
            },
            "strategy": {
                "value_proposition": strategy.value_proposition if strategy else None,
                "icp": strategy.icp if strategy else None,
                "key_messages": strategy.key_messages if strategy else None,
                "pain_points": strategy.pain_points if strategy else None,
                "benefits": strategy.benefits if strategy else None,
                "objections": strategy.objections if strategy else None,
                "cta": strategy.cta if strategy else None,
            } if strategy else None,
            "assets": [
                {"type": a.asset_type, "title": a.title, "content": a.content}
                for a in assets
            ],
        }
        dest.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    elif fmt == "docx":
        try:
            from docx import Document as DocxDocument
            doc = DocxDocument()
            doc.add_heading(f"{project.name} — Pack GTM", 0)
            if strategy and strategy.value_proposition:
                doc.add_heading("Proposition de Valeur", 1)
                doc.add_paragraph(strategy.value_proposition)
            if strategy and strategy.key_messages:
                doc.add_heading("Messages Clés", 1)
                doc.add_paragraph(strategy.key_messages)
            if strategy and strategy.cta:
                doc.add_heading("Call-to-Action", 1)
                doc.add_paragraph(strategy.cta)
            for asset in assets:
                doc.add_heading(asset.title, 1)
                doc.add_paragraph(asset.content or "")
            doc.save(str(dest))
        except Exception:
            dest.write_text(content, encoding="utf-8")
    elif fmt == "pdf":
        if _HAS_REPORTLAB:
            doc = SimpleDocTemplate(str(dest), pagesize=letter)
            styles = getSampleStyleSheet()
            story = []
            for line in content.split("\n"):
                if line.strip():
                    story.append(Paragraph(line, styles["Normal"]))
                story.append(Spacer(1, 6))
            doc.build(story)
        else:
            # Fallback : sauver en texte avec extension .txt
            dest = dest.with_suffix(".txt")
            dest.write_text(content, encoding="utf-8")
            filename = filename.replace(".pdf", "_version_texte.txt")
    elif fmt == "pptx":
        if _HAS_PPTX:
            prs = Presentation()
            slide_layout = prs.slide_layouts[1]  # Title and content
            for i, line in enumerate(content.split("\n")):
                if line.strip():
                    slide = prs.slides.add_slide(slide_layout)
                    slide.shapes.title.text = line[:80]
                    slide.placeholders[1].text = line
            prs.save(str(dest))
        else:
            # Fallback : sauver en texte avec extension .txt
            dest = dest.with_suffix(".txt")
            dest.write_text(content, encoding="utf-8")
            filename = filename.replace(".pptx", "_version_texte.txt")

    size = dest.stat().st_size if dest.exists() else len(content.encode("utf-8"))
    export = Export(
        project_id=project_id,
        format=fmt,
        filename=filename,
        storage_path=str(dest),
        size_bytes=size,
        status="done",
    )
    session.add(export)
    await session.commit()
    await session.refresh(export)
    return ExportRead.model_validate(export)


@router.get("/{project_id}/exports", response_model=list[ExportRead])
async def list_exports(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[ExportRead]:
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(Export).where(Export.project_id == project_id).order_by(Export.created_at.desc())
    )
    return [ExportRead.model_validate(e) for e in result.scalars().all()]


@router.get("/{project_id}/exports/{export_id}/download")
async def download_export(
    project_id: UUID,
    export_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
):
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(Export).where(Export.id == export_id, Export.project_id == project_id)
    )
    export = result.scalar_one_or_none()
    if not export or not export.storage_path:
        raise HTTPException(status_code=404, detail="Export introuvable.")
    path = Path(export.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fichier non trouvé sur le disque.")

    media_type_map = {
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "pdf": "application/pdf",
        "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "json": "application/json",
        "txt": "text/plain",
    }
    return FileResponse(
        path=str(path),
        filename=export.filename,
        media_type=media_type_map.get(export.format, "application/octet-stream"),
    )
