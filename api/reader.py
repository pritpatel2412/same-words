"""Compare a text-only run with first guesses drawn from its case list."""

import json

from fastapi import Response

from api.language_wars import read_counts
from api.reader_snapshot import ReaderSnapshot, load_snapshot
from api.statistics import metric
from pipeline.config import DATA


def comparison(snapshot: ReaderSnapshot, counts: dict[str, tuple[int, int]]) -> dict:
    hits = total = covered = 0
    for case_id in snapshot.case_ids:
        correct, attempts = counts.get(case_id, (0, 0))
        hits += correct
        total += attempts
        covered += int(attempts > 0)
    return {
        "model": snapshot.model,
        "run_date": snapshot.run_date,
        "reader": metric(snapshot.hits, snapshot.n),
        "listeners": metric(hits, total),
        "covered_rounds": covered,
        "chance": round(1 / 3, 4),
    }


def reader_data() -> Response:
    snapshot = load_snapshot(DATA / "reader_snapshot.json")
    result = comparison(snapshot, read_counts(snapshot.case_ids)) if snapshot else None
    return Response(json.dumps(result), media_type="application/json", headers={"Cache-Control": "no-store"})
