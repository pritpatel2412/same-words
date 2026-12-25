"""Public comparison of text-only predictions and first guesses on the same cases."""

import json
from pathlib import Path
from typing import Annotated

from fastapi import Response
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from api.language_wars import read_counts
from api.statistics import metric
from pipeline.config import DATA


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


def comparison(snapshot: ReaderSnapshot, counts: dict[str, tuple[int, int]]) -> dict:
    hits = total = 0
    for case_id in snapshot.case_ids:
        correct, attempts = counts.get(case_id, (0, 0))
        hits += correct
        total += attempts
    return {
        "model": snapshot.model,
        "run_date": snapshot.run_date,
        "reader": metric(snapshot.hits, snapshot.n),
        "listeners": metric(hits, total),
        "chance": round(1 / 3, 4),
    }


def reader_data() -> Response:
    snapshot = load_snapshot(DATA / "reader_snapshot.json")
    result = comparison(snapshot, read_counts(snapshot.case_ids)) if snapshot else None
    return Response(json.dumps(result), media_type="application/json", headers={"Cache-Control": "no-store"})
