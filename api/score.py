"""Score the current browser's recorded first guesses, never client-supplied totals."""

import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from api import database
from pipeline.config import DATA

router = APIRouter()


class ScoreRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session: UUID
    rounds: list[Annotated[str, Field(pattern=r"^c\d{2}$")]] = Field(max_length=99)


def scorecard(rows: list[tuple], rounds: list[str]) -> dict:
    scores = {}
    for case_id, correct, intended, heard, language in rows:
        if case_id not in rounds or case_id in scores:
            continue
        labels = json.loads(heard)
        matches = sum(labels[key] == mood for key, mood in json.loads(intended).items())
        scores[case_id] = (int(correct), matches, language)
    return {
        "rounds": [case_id for case_id in dict.fromkeys(rounds) if case_id in scores],
        "played": len(scores),
        "solved": sum(item[0] for item in scores.values()),
        "matches": sum(item[1] for item in scores.values()),
        "voices": 3 * len(scores),
        "languages": len({item[2] for item in scores.values()}),
    }


@router.post("/api/score")
def score(payload: ScoreRequest) -> dict:
    session = str(payload.session)
    if database.connection_url():
        with database.connect() as db:
            rows = db.execute("""
                SELECT case_id, correct, intended, perceived, language
                FROM same_words.guesses WHERE session = %s
            """, (session,)).fetchall()
    else:
        filename = "review.db" if os.environ.get("SAME_WORDS_REVIEW") == "1" else "guesses.db"
        path = Path(os.environ.get("SAME_WORDS_STATE_DIR", DATA)) / filename
        rows = []
        if path.is_file():
            with closing(sqlite3.connect(path)) as db:
                rows = db.execute("""
                    SELECT case_id, correct, intended, perceived, language
                    FROM game_guesses WHERE session = ?
                """, (session,)).fetchall()
    return scorecard(rows, payload.rounds)
