"""Aggregate anonymous first guesses, excluding the local review database."""
import json
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from api import database
from api.reader_snapshot import load_snapshot
from api.traffic import SIGNAL_ORDER, combine_signal
from pipeline.cases import SPEAKERS
from pipeline.config import DATA, ROOT
from pipeline.schema import EMOTIONS

router = APIRouter()
FIELDS = "session, correct, language, speakers, intended, perceived"


def wilson(hits: int, n: int) -> tuple[float, float] | None:
    if n == 0:
        return None
    z = 1.96
    p = hits / n
    centre = p + z * z / (2 * n)
    margin = z * (p * (1 - p) / n + z * z / (4 * n * n)) ** .5
    scale = 1 + z * z / n
    return (0 if hits == 0 else (centre - margin) / scale,
            1 if hits == n else (centre + margin) / scale)


def metric(hits: int, n: int) -> dict:
    return {"hits": hits, "n": n, "interval": wilson(hits, n), "early": n < 20}


_cache: tuple[str, int, float, list[tuple]] | None = None


def read_results() -> list[tuple]:
    global _cache
    url = database.connection_url()
    path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "guesses.db"
    key = url or str(path)
    epoch = database.read_epoch()
    now = time.monotonic()
    if _cache and _cache[0] == key and _cache[1] == epoch and now < _cache[2]:
        return _cache[3]
    if url:
        with database.connect() as db:
            rows = db.execute(f"SELECT {FIELDS}, traffic_signal, case_id FROM same_words.guesses").fetchall()
    elif path.is_file():
        with closing(sqlite3.connect(path)) as db:
            rows = db.execute(f"SELECT {FIELDS}, NULL, case_id FROM game_guesses").fetchall()
    else:
        rows = []
    _cache = (key, epoch, now + 5.0, rows)
    return rows


def summarise(rows: list[tuple], language: str | None = None, speaker: int | None = None) -> dict:
    traffic_by_session: dict[str, str] = {}
    solved = guesses = matched = labels = 0
    counts = {mood: dict.fromkeys(EMOTIONS, 0) for mood in EMOTIONS}
    for session, correct, lang, cast, intended, perceived, *metadata in rows:
        if language and language != lang:
            continue
        previous = traffic_by_session.get(session, "unknown")
        traffic_by_session[session] = combine_signal(previous, metadata[0] if metadata else None)
        guesses += 1
        solved += int(correct)
        voices, heard = json.loads(cast), json.loads(perceived)
        for person, delivery in json.loads(intended).items():
            if speaker is not None and voices[person] != SPEAKERS[speaker]:
                continue
            counts[delivery][heard[person]] += 1
            matched += int(delivery == heard[person])
            labels += 1
    matrix = {
        mood: {"counts": cells, **metric(cells[mood], sum(cells.values()))}
        for mood, cells in counts.items()
    }
    confusions = sorted(
        (
            {"intended": mood, "heard": heard, "count": count, "total": matrix[mood]["n"]}
            for mood, cells in counts.items()
            for heard, count in cells.items()
            if heard != mood and count > 0
        ),
        key=lambda item: (-item["count"], item["intended"], item["heard"]),
    )[:5]
    return {
        "players": len(traffic_by_session), "guesses": guesses, "solved": metric(solved, guesses),
        "traffic": {signal: sum(kind == signal for kind in traffic_by_session.values()) for signal in SIGNAL_ORDER},
        "match": metric(matched, labels), "matrix": matrix, "top_confusions": confusions,
        "languages": sorted({row[2] for row in rows}),
    }


@router.get("/api/report")
def report(language: str | None = Query(default=None, pattern="^[a-z]{2}-IN$"),
           speaker: int | None = Query(default=None, ge=0, le=2),
           cohort: Literal["reader"] | None = None) -> dict:
    if not cohort:
        return summarise(read_results(), language, speaker)
    if language:
        raise HTTPException(422, "Choose the Reader run or a language.")
    run = load_snapshot(DATA / "reader_snapshot.json")
    if not run:
        raise HTTPException(404, "Reader run unavailable.")
    # Use only the saved rounds, even when more Hindi cases are published.
    ids = set(run.case_ids)
    all_rows = read_results()
    rows = [row for row in all_rows if row[-1] in ids]
    result = summarise(rows, speaker=speaker)
    # Keep other languages reachable when the page opens on this comparison.
    result["languages"] = sorted({row[2] for row in all_rows})
    return {**result, "reader_rounds": run.n, "covered_rounds": len({row[-1] for row in rows})}


@router.get("/report", include_in_schema=False)
def report_page() -> FileResponse:
    return FileResponse(ROOT / "web" / "report.html", headers={
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=600",
    })
