"""Routes du journal d'audit (Audit Log) — SUPER_ADMIN uniquement."""
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.audit_log_service import list_audit_logs
from app.auth.dependencies import require_super_admin
from app.auth.schemas import AuditLogFilter, AuditLogList
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/admin/audit-log", tags=["audit-log"])


@router.get("", response_model=AuditLogList)
async def get_audit_log(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(require_super_admin),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    action: str | None = Query(None, max_length=100),
    actor_email: str | None = Query(None, max_length=320),
    target_type: str | None = Query(None, max_length=64),
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
) -> AuditLogList:
    """Liste paginée des événements d'audit avec filtres (SUPER_ADMIN uniquement)."""
    return await list_audit_logs(
        session,
        page=page,
        page_size=page_size,
        action=action,
        actor_email=actor_email,
        target_type=target_type,
        date_from=date_from,
        date_to=date_to,
    )
