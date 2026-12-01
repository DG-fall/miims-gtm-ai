import pytest
from pydantic import ValidationError

from app.common.enums import ProjectStatus
from app.projects.schemas import ProjectUpdate


def test_project_status_rejects_unknown_value() -> None:
    with pytest.raises(ValidationError):
        ProjectUpdate(status="NOT_A_STATUS")  # type: ignore[arg-type]
    assert ProjectUpdate(status=ProjectStatus.REVIEW).status is ProjectStatus.REVIEW
