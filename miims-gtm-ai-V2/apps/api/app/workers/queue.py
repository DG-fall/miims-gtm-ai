from typing import Protocol


class JobNotImplemented(RuntimeError):
    """Le lot T1 ne traite encore aucun job métier."""


class JobQueue(Protocol):
    def enqueue(self, job_name: str) -> None: ...


class DramatiqJobQueue:
    """Adaptateur Dramatiq. L'implémentation peut être remplacée derrière JobQueue."""

    def enqueue(self, job_name: str) -> None:
        raise JobNotImplemented(f"Job non disponible dans T1 : {job_name}")
