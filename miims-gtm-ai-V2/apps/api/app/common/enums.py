from enum import StrEnum


class UserRole(StrEnum):
    USER = "USER"
    ADMIN = "ADMIN"
    SUPER_ADMIN = "SUPER_ADMIN"


class PrivacyLevel(StrEnum):
    PUBLIC = "PUBLIC"
    INTERNAL = "INTERNAL"
    CONFIDENTIAL = "CONFIDENTIAL"


class ProjectStatus(StrEnum):
    DRAFT = "DRAFT"
    KNOWLEDGE_READY = "KNOWLEDGE_READY"
    STRATEGY_REVIEW = "STRATEGY_REVIEW"
    CONTENT_GENERATION = "CONTENT_GENERATION"
    REVIEW = "REVIEW"
    APPROVED = "APPROVED"
    EXPORTED = "EXPORTED"


class ClaimStatus(StrEnum):
    VERIFIED = "verified"
    INFERRED = "inferred"
    UNSUPPORTED = "unverified"
    USER_VALIDATED = "verified"
    CONFLICTING = "disputed"
    DISPUTED = "disputed"
