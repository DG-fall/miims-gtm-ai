from fastapi import APIRouter

from app.ai.router import router as ai_router

from . import (
    admin,
    admin_stats,
    assets,
    auth,
    audit_log,
    brand,
    claims,
    documents,
    email,
    exports,
    health,
    jobs,
    knowledge,
    linkedin,
    localization,
    organizations,
    projects,
    project_members,
    review,
    strategy,
    super_admin,
)

router = APIRouter()
for module in (
    auth,
    projects,
    project_members,
    documents,
    knowledge,
    strategy,
    assets,
    claims,
    brand,
    email,
    linkedin,
    localization,
    review,
    exports,
    jobs,
    health,
    admin,
    admin_stats,
    audit_log,
    super_admin,
    organizations,
):
    router.include_router(module.router)

router.include_router(ai_router)
