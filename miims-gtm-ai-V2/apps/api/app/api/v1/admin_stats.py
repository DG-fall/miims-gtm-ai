"""Routes de statistiques admin (dashboard)."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.admin_stats_service import get_admin_stats
from app.auth.dependencies import require_admin
from app.auth.schemas import AdminStats
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/admin/stats", tags=["admin-stats"])


@router.get("", response_model=AdminStats)
async def get_stats(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_admin),
) -> AdminStats:
    """Retourne les statistiques globales de la plateforme (ADMIN et SUPER_ADMIN)."""
    stats = await get_admin_stats(session, current_user)
    return AdminStats(**stats)
