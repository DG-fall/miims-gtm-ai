"""Service de journal d'audit (Audit Log) avec filtres et pagination."""
from datetime import datetime, timezone
from typing import Sequence
from uuid import UUID

from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.schemas import AuditLogItem, AuditLogList
from app.db.models.audit_event import AuditEvent
from app.db.models.user import User


async def list_audit_logs(
    session: AsyncSession,
    *,
    page: int = 1,
    page_size: int = 25,
    action: str | None = None,
    actor_email: str | None = None,
    target_type: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
) -> AuditLogList:
    """Retourne la liste paginée des événements d'audit avec filtres optionnels."""
    query = select(AuditEvent).options(selectinload(AuditEvent.actor))

    # Filtres
    if action:
        query = query.where(AuditEvent.action.ilike(f"%{action}%"))
    if actor_email:
        query = query.join(User, AuditEvent.actor_id == User.id).where(
            User.email.ilike(f"%{actor_email}%")
        )
    if target_type:
        query = query.where(AuditEvent.target_type.ilike(f"%{target_type}%"))
    if date_from:
        query = query.where(AuditEvent.created_at >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.where(AuditEvent.created_at <= datetime.fromisoformat(date_to))

    # Total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await session.execute(count_query)).scalar() or 0

    # Pagination
    offset = (page - 1) * page_size
    query = query.order_by(AuditEvent.created_at.desc()).offset(offset).limit(page_size)
    result = await session.execute(query)
    events = result.scalars().all()

    # Pages
    pages = max(1, (total + page_size - 1) // page_size)

    items: list[AuditLogItem] = []
    for event in events:
        actor_email = None
        actor_role = None
        if event.actor:
            actor_email = event.actor.email
            actor_role = event.actor.role.value if hasattr(event.actor.role, "value") else str(event.actor.role)

        items.append(
            AuditLogItem(
                id=event.id,
                action=event.action,
                target_type=event.target_type,
                target_id=event.target_id,
                details=event.details,
                created_at=event.created_at,
                actor_email=actor_email,
                actor_role=actor_role,
            )
        )

    return AuditLogList(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )
