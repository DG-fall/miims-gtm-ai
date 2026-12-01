class DomainError(Exception):
    code = "DOMAIN_ERROR"
    status_code = 400

    def __init__(self, message: str = "Erreur métier.") -> None:
        super().__init__(message)


class ProjectNotFound(DomainError):
    code = "PROJECT_NOT_FOUND"
    status_code = 404

    def __init__(self) -> None:
        super().__init__("Projet introuvable.")


class ProjectAccessDenied(DomainError):
    code = "PROJECT_ACCESS_DENIED"
    status_code = 403

    def __init__(self) -> None:
        super().__init__("Accès au projet refusé.")


class EmailAlreadyRegistered(DomainError):
    code = "EMAIL_ALREADY_REGISTERED"
    status_code = 409

    def __init__(self) -> None:
        super().__init__("Un compte existe déjà pour cet email.")


class InvalidCredentials(DomainError):
    code = "INVALID_CREDENTIALS"
    status_code = 401

    def __init__(self, message: str = "Identifiants invalides.") -> None:
        super().__init__(message)


class InvalidToken(DomainError):
    code = "INVALID_TOKEN"
    status_code = 401

    def __init__(self, message: str = "Jeton d'authentification invalide.") -> None:
        super().__init__(message)


class AIProviderNotConfigured(DomainError):
    code = "AI_PROVIDER_NOT_CONFIGURED"
    status_code = 503

    def __init__(self) -> None:
        super().__init__("Aucun fournisseur IA n'est configuré.")


class AIProviderError(DomainError):
    code = "AI_PROVIDER_ERROR"
    status_code = 502

    def __init__(self, message: str = "Erreur du fournisseur IA.") -> None:
        super().__init__(message)


class StrategyNotApproved(DomainError):
    pass


class PrivacyPolicyBlock(DomainError):
    pass


class QualityGateFailed(DomainError):
    pass


class InsufficientRole(DomainError):
    code = "INSUFFICIENT_ROLE"
    status_code = 403

    def __init__(self, required: str, current: str) -> None:
        super().__init__(f"Rôle insuffisant : {required} requis, {current} actuel.")
        self.required = required
        self.current = current


class CannotModifyOwnRole(DomainError):
    code = "CANNOT_MODIFY_OWN_ROLE"
    status_code = 403

    def __init__(self) -> None:
        super().__init__("Vous ne pouvez pas modifier votre propre rôle.")


class AdminCannotManageSuperAdmin(DomainError):
    code = "ADMIN_CANNOT_MANAGE_SUPER_ADMIN"
    status_code = 403

    def __init__(self) -> None:
        super().__init__("Un ADMIN ne peut pas créer ou modifier un SUPER_ADMIN.")


class UserNotFound(DomainError):
    code = "USER_NOT_FOUND"
    status_code = 404

    def __init__(self) -> None:
        super().__init__("Utilisateur introuvable.")


class OrganizationAccessDenied(DomainError):
    code = "ORGANIZATION_ACCESS_DENIED"
    status_code = 403

    def __init__(self) -> None:
        super().__init__("Accès à cette organisation refusé.")


class LinkedInNotConnected(DomainError):
    code = "LINKEDIN_NOT_CONNECTED"
    status_code = 400

    def __init__(self) -> None:
        super().__init__("Compte LinkedIn non connecté. Connectez votre compte d'abord.")

class LinkedInTokenExpired(DomainError):
    code = "LINKEDIN_TOKEN_EXPIRED"
    status_code = 401

    def __init__(self) -> None:
        super().__init__("Jeton LinkedIn expiré. Reconnectez votre compte.")

class LinkedInAPIError(DomainError):
    code = "LINKEDIN_API_ERROR"
    status_code = 502

    def __init__(self, message: str = "Erreur API LinkedIn.") -> None:
        super().__init__(message)
