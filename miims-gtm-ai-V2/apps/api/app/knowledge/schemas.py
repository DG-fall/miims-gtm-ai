"""Knowledge Intelligence: schemas.py."""
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    filename: str
    mime_type: str
    size_bytes: int
    status: str
    storage_path: str | None = None
    created_at: datetime


class KnowledgeItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    document_id: UUID | None
    item_type: str
    content: str
    confidence: float
    source_ref: str | None
    language: str
    created_at: datetime


class PipelineStatus(BaseModel):
    total_documents: int
    done: int
    pending: int
    processing: int
    error: int
    knowledge_items_count: int
