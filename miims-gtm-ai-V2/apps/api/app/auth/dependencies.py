"""Dépendances d'autorisation RBAC.

Fournit require_user(), require_admin() et require_super_admin() pour protéger les routes.
"""
from fastapi import Depends, HTTPException

from app.auth.current_user import get_current_user
from app.common.enums import UserRole
from app.common.errors import (
    AdminCannotManageSuperAdmin,
    CannotModifyOwnRole,
    InsufficientRole,
    OrganizationAccessDenied,
    UserNotFound,
)
from app.db.models.user import User


def require_user(current_user: User = Depends(get_current_user)) -> User:
    """Tout utilisateur authentifié et actif."""
    if not current_user.is_active:
        raise HTTPException(status_code=403, detail="Compte désactivé.")
    return current_user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Utilisateur avec rôle ADMIN ou SUPER_ADMIN, compte actif."""
    if not current_user.is_active:
        raise HTTPException(status_code=403, detail="Compte désactivé.")
    if current_user.role not in (UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value):
        raise InsufficientRole(required="ADMIN", current=str(current_user.role))
    return current_user


def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Utilisateur avec rôle SUPER_ADMIN uniquement, compte actif."""
    if not current_user.is_active:
        raise HTTPException(status_code=403, detail="Compte désactivé.")
    if current_user.role != UserRole.SUPER_ADMIN.value:
        raise InsufficientRole(required="SUPER_ADMIN", current=str(current_user.role))
    return current_user


def ensure_not_self(target_user_id, current_user: User) -> None:
    """Vérifie que l'utilisateur ne modifie pas son propre rôle."""
    if str(target_user_id) == str(current_user.id):
        raise CannotModifyOwnRole()


def ensure_admin_cannot_manage_super_admin(
    target_role: str | UserRole, current_user: User
) -> None:
    """Un ADMIN ne peut pas créer/modifier un SUPER_ADMIN."""
    target_role_str = target_role.value if isinstance(target_role, UserRole) else str(target_role)
    if str(current_user.role) == UserRole.ADMIN.value and target_role_str == UserRole.SUPER_ADMIN.value:
        raise AdminCannotManageSuperAdmin()


def ensure_organization_isolation(
    target_organization_id, current_user: User
) -> None:
    """Un ADMIN ne peut gérer que les utilisateurs de sa propre organisation.
    Le SUPER_ADMIN n'a pas cette restriction."""
    if str(current_user.role) == UserRole.SUPER_ADMIN.value:
        return
    if str(current_user.role) == UserRole.ADMIN.value:
        if current_user.organization_id is None:
            raise OrganizationAccessDenied()
        if str(target_organization_id) != str(current_user.organization_id):
            raise OrganizationAccessDenied()
