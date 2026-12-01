"""Service d'audit pour journaliser les actions sensibles."""
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.audit_event import AuditEvent


async def log_audit_event(
    session: AsyncSession,
    *,
    actor_id,
    action: str,
    target_type: str | None = None,
    target_id=None,
    details: str | None = None,
) -> None:
    """Crée une entrée d'audit pour une action sensible."""
    event = AuditEvent(
        actor_id=actor_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=details,
    )
    session.add(event)
    await session.flush()
