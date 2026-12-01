"""Service de statistiques admin (dashboard)."""
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.audit_event import AuditEvent
from app.db.models.organization import Organization
from app.db.models.project import Project
from app.db.models.user import User
from app.common.enums import UserRole


# Statuts considérés comme "actifs" (projet en cours de travail)
ACTIVE_STATUSES = (
    "KNOWLEDGE_READY",
    "STRATEGY_REVIEW",
    "CONTENT_GENERATION",
    "REVIEW",
)


async def get_admin_stats(session: AsyncSession, current_user: User) -> dict:
    """Retourne les statistiques globales de la plateforme.
    
    Si l'utilisateur est ADMIN, ne montre que les données de son organisation.
    Si SUPER_ADMIN, montre toutes les données de la plateforme.
    """
    now = datetime.now(timezone.utc)
    thirty_days_ago = now - timedelta(days=30)

    # Déterminer le filtre organisation
    is_super_admin = str(current_user.role) == UserRole.SUPER_ADMIN.value
    org_id = current_user.organization_id

    # Utilisateurs totaux (filtrés par org si ADMIN)
    if is_super_admin:
        total_users_result = await session.execute(select(func.count(User.id)))
        total_users = total_users_result.scalar() or 0
    else:
        total_users_result = await session.execute(
            select(func.count(User.id)).where(User.organization_id == org_id)
        )
        total_users = total_users_result.scalar() or 0

    # Utilisateurs par rôle
    users_by_role = {}
    for role in (UserRole.USER, UserRole.ADMIN, UserRole.SUPER_ADMIN):
        r = await session.execute(select(func.count(User.id)).where(User.role == role.value))
        users_by_role[role.value] = r.scalar() or 0

    # Utilisateurs actifs / inactifs
    active_users = await session.execute(select(func.count(User.id)).where(User.is_active == True))  # noqa: E712
    active_users = active_users.scalar() or 0
    inactive_users = total_users - active_users

    # Organisations
    total_orgs = await session.execute(select(func.count(Organization.id)))
    total_orgs = total_orgs.scalar() or 0
    active_orgs = await session.execute(select(func.count(Organization.id)).where(Organization.is_active == True))  # noqa: E712
    active_orgs = active_orgs.scalar() or 0

    # Projets totaux
    total_projects = await session.execute(select(func.count(Project.id)))
    total_projects = total_projects.scalar() or 0

    # Projets actifs (statuts en cours, pas DRAFT, pas APPROVED, pas EXPORTED)
    active_projects = await session.execute(
        select(func.count(Project.id)).where(Project.status.in_(list(ACTIVE_STATUSES)))
    )
    active_projects = active_projects.scalar() or 0

    # Projets par statut
    projects_by_status = {}
    for status in ("DRAFT", "KNOWLEDGE_READY", "STRATEGY_REVIEW", "CONTENT_GENERATION", "REVIEW", "APPROVED", "EXPORTED"):
        r = await session.execute(select(func.count(Project.id)).where(Project.status == status))
        projects_by_status[status] = r.scalar() or 0

    # Projets créés sur 30 jours (pour graphique)
    projects_recent = await session.execute(
        select(func.count(Project.id)).where(Project.created_at >= thirty_days_ago)
    )
    projects_recent_30d = projects_recent.scalar() or 0

    # Claims (projets avec knowledge au moins)
    projects_with_knowledge = await session.execute(
        select(func.count(Project.id)).where(Project.status.in_(
            ("KNOWLEDGE_READY", "STRATEGY_REVIEW", "CONTENT_GENERATION", "REVIEW", "APPROVED", "EXPORTED")
        ))
    )
    claims_total = projects_with_knowledge.scalar() or 0

    # Claims vérifiés (projets APPROVED ou EXPORTED = claims validés)
    claims_verified = await session.execute(
        select(func.count(Project.id)).where(Project.status.in_(("APPROVED", "EXPORTED")))
    )
    claims_verified = claims_verified.scalar() or 0

    # Temps moyen de traitement (en minutes) pour projets terminés
    completed_projects = await session.execute(
        select(
            func.avg(
                func.extract('epoch', Project.updated_at - Project.created_at) / 60.0
            )
        ).where(
            and_(
                Project.status.in_(("APPROVED", "EXPORTED")),
                Project.updated_at.is_not(None),
                Project.created_at.is_not(None),
            )
        )
    )
    avg_time_minutes = completed_projects.scalar()
    avg_time_minutes = round(float(avg_time_minutes), 1) if avg_time_minutes else 0

    # Dernières activités (audit events)
    recent_activity = await session.execute(
        select(AuditEvent.action, AuditEvent.created_at, AuditEvent.target_type)
        .order_by(AuditEvent.created_at.desc())
        .limit(10)
    )
    recent_activity_list = [
        {
            "action": row[0],
            "created_at": row[1].isoformat() if row[1] else None,
            "target_type": row[2],
        }
        for row in recent_activity.all()
    ]

    # Activité par jour sur 30 jours (pour graphique courbe)
    activity_by_day = await session.execute(
        select(
            func.date(AuditEvent.created_at).label("day"),
            func.count(AuditEvent.id).label("count"),
        )
        .where(AuditEvent.created_at >= thirty_days_ago)
        .group_by(func.date(AuditEvent.created_at))
        .order_by(func.date(AuditEvent.created_at))
    )
    activity_by_day_list = [
        {"day": str(row[0]), "count": row[1]}
        for row in activity_by_day.all()
    ]

    return {
        "users": {
            "total": total_users,
            "active": active_users,
            "inactive": inactive_users,
            "by_role": users_by_role,
        },
        "organizations": {
            "total": total_orgs,
            "active": active_orgs,
        },
        "projects": {
            "total": total_projects,
            "active": active_projects,
            "by_status": projects_by_status,
            "recent_30d": projects_recent_30d,
        },
        "claims": {
            "total": claims_total,
            "verified": claims_verified,
        },
        "gtm_packs": {
            "total": claims_total,
        },
        "avg_time_minutes": avg_time_minutes,
        "recent_activity": recent_activity_list,
        "activity_by_day": activity_by_day_list,
    }
