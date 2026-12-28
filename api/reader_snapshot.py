"""Validate the shared text-only run without importing its scoring or HTTP routes."""

from pathlib import Path
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator


class ReaderSnapshot(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: str
    case_ids: list[Annotated[str, Field(pattern=r"^c\d{2}$")]] = Field(min_length=1, max_length=99)
    hits: int = Field(ge=0)
    n: int = Field(gt=0)
    run_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")

    @model_validator(mode="after")
    def validate_counts(self) -> "ReaderSnapshot":
        if self.hits > self.n or len(set(self.case_ids)) != self.n or len(self.case_ids) != self.n:
            raise ValueError("Reader counts must match the unique rounds evaluated.")
        return self


def load_snapshot(path: Path) -> ReaderSnapshot | None:
    try:
        return ReaderSnapshot.model_validate_json(path.read_bytes())
    except (OSError, ValidationError):
        return None
