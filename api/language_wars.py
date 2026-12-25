"""Comparable first-guess standings for the park bench across spoken languages."""

import os
import sqlite3
from contextlib import closing
from fractions import Fraction
from pathlib import Path

from fastapi import Response
from fastapi.responses import FileResponse

from api import database
from api.game import AUDIO, available_cases, playable
from api.statistics import metric
from pipeline.config import DATA, ROOT

PARK_BENCH = "c01"
MIN_GUESSES = 5


def standings(rounds: dict[str, str], counts: dict[str, tuple[int, int]]) -> list[dict]:
    teams = []
    for language, case_id in rounds.items():
        hits, total = counts.get(case_id, (0, 0))
        score = Fraction(hits, total) if total >= MIN_GUESSES else None
        teams.append((language, case_id, metric(hits, total), score))
    teams.sort(key=lambda t: (t[3] is None, -(t[3] or 0), -t[2]["n"], t[0]))
    result = []
    rank, previous = 0, None
    for position, (language, case_id, solve, score) in enumerate(teams, 1):
        if score != previous:
            rank = position
        previous = score
        result.append({"language": language, "case_id": case_id, "solve": solve,
                       "rank": rank if score is not None else None})
    return result


def read_counts(case_ids: list[str]) -> dict[str, tuple[int, int]]:
    if not case_ids:
        return {}
    if database.connection_url():
        with database.connect() as conn:
            rows = conn.execute("""
                SELECT case_id, SUM(CASE WHEN correct THEN 1 ELSE 0 END), COUNT(*)
                FROM same_words.guesses WHERE case_id = ANY(%s) GROUP BY case_id
            """, (case_ids,)).fetchall()
    else:
        path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "guesses.db"
        if not path.is_file():
            return {}
        # Review mode writes to review.db. A file with only player handles may lack guesses.
        with closing(sqlite3.connect(path)) as conn:
            exists = conn.execute("SELECT 1 FROM sqlite_master WHERE name='game_guesses'").fetchone()
            if not exists:
                return {}
            parameters = ",".join("?" for _ in case_ids)
            rows = conn.execute(f"""
                SELECT case_id, SUM(correct), COUNT(*)
                FROM game_guesses WHERE case_id IN ({parameters}) GROUP BY case_id
            """, case_ids).fetchall()
    return {case_id: (int(hits), int(total)) for case_id, hits, total in rows}


def language_wars_data(response: Response) -> dict:
    rounds: dict[str, str] = {}
    for entry in available_cases():
        case = entry["case"]
        if (entry.get("approved") is True and case.get("source_id", case["id"]) == PARK_BENCH
                and playable(entry, AUDIO)):
            rounds[case["lang"]] = case["id"]
    response.headers["Cache-Control"] = "public, max-age=15, s-maxage=30, stale-while-revalidate=120"
    response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=30, stale-while-revalidate=120"
    return {"min_guesses": MIN_GUESSES, "teams": standings(rounds, read_counts(list(rounds.values())))}


def language_wars_page() -> FileResponse:
    return FileResponse(ROOT / "web" / "language-wars.html", headers={
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=600",
    })
