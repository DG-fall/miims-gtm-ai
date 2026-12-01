from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True)
class EntityRef:
    id: UUID
