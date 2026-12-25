"""Anonymous global leaderboard with deterministic funny handles and server-owned ranking."""

import hashlib
import json
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Query, Response
from fastapi.responses import FileResponse
from psycopg import Error as PsycopgError
from pydantic import BaseModel, ConfigDict

from api import database
from pipeline.config import DATA, ROOT

router = APIRouter()

ADJECTIVES = (
    "Sly", "Shy", "Calm", "Spicy", "Noisy", "Crisp", "Bold", "Moody",
    "Tiny", "Quiet", "Swift", "Sneaky", "Cool", "Zesty", "Mellow", "Sharp",
    "Lazy", "Witty", "Lucky", "Cosmic", "Soft", "Chill", "Fierce", "Groovy",
    "Fuzzy", "Minty", "Breezy", "Dapper", "Funky", "Nimble", "Picky", "Snug",
)
NOUNS = (
    "Chai", "Samosa", "Tabla", "Mango", "Lassi", "Biryani", "Sitar", "Auto",
    "Dosa", "Jalebi", "Flute", "Echo", "Vibe", "Bass", "Kulfi", "Chutney",
    "Pakora", "Tiffin", "Banyan", "Peacock", "Rickshaw", "Monsoon", "Paratha", "Ghee",
    "Radio", "Vinyl", "Mic", "Treble", "Pulse", "Sonar", "Wave", "Tempo",
)
FIELDS = "session, correct, language, intended, perceived, recorded_at"


class RerollRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session: UUID


def handle_for(session: str, salt: int = 0) -> str:
    digest = hashlib.sha256(f"same-words:{session}:{salt}".encode()).digest()
    adj = ADJECTIVES[digest[0] % len(ADJECTIVES)]
    noun = NOUNS[digest[1] % len(NOUNS)]
    tag = (digest[2] % 99) + 1
    return f"{adj}{noun}-{tag:02d}"


def rank_tier(solved_rate: float, ear_rate: float, played: int) -> str:
    if played < 2:
        return "Rookie"
    score = 0.6 * solved_rate + 0.4 * ear_rate
    if score >= 0.8:
        return "Lie Detector"
    if score >= 0.65:
        return "Echo Master"
    if score >= 0.5:
        return "Pitch Pro"
    return "Sound Sleuth"


def _best_streak(flags: list[bool]) -> int:
    best = run = 0
    for hit in flags:
        run = run + 1 if hit else 0
        best = max(best, run)
    return best


_lb_cache: tuple[str, int, float, tuple[list[tuple], dict[str, int]]] | None = None
_handles_missing_until = 0.0


def _load_rows_and_salts() -> tuple[list[tuple], dict[str, int]]:
    global _lb_cache, _handles_missing_until
    url = database.connection_url()
    path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "guesses.db"
    key, epoch, now = url or str(path), database.read_epoch(), time.monotonic()
    if _lb_cache and _lb_cache[0] == key and _lb_cache[1] == epoch and now < _lb_cache[2]:
        return _lb_cache[3]
    if url:
        with database.connect() as db:
            rows = db.execute(f"SELECT {FIELDS} FROM same_words.guesses ORDER BY recorded_at ASC").fetchall()
            salts: dict[str, int] = {}
            if now >= _handles_missing_until:
                try:
                    salts = dict(db.execute("SELECT session, salt FROM same_words.player_handles").fetchall())
                except PsycopgError:
                    db.rollback()
                    _handles_missing_until = now + 300.0
    elif path.is_file():
        with closing(sqlite3.connect(path)) as db:
            rows = db.execute(f"SELECT {FIELDS} FROM game_guesses ORDER BY recorded_at ASC").fetchall()
            exists = db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='player_handles'").fetchone()
            salts = dict(db.execute("SELECT session, salt FROM player_handles").fetchall()) if exists else {}
    else:
        rows, salts = [], {}
    _lb_cache = (key, epoch, now + 5.0, (rows, salts))
    return rows, salts


def _bump_salt(session: str) -> int:
    if database.connection_url():
        with database.connect() as db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS same_words.player_handles (
                    session text PRIMARY KEY, salt integer NOT NULL DEFAULT 0
                )
            """)
            row = db.execute("""
                INSERT INTO same_words.player_handles (session, salt) VALUES (%s, 1)
                ON CONFLICT (session) DO UPDATE SET salt = same_words.player_handles.salt + 1
                RETURNING salt
            """, (session,)).fetchone()
            return int(row[0]) if row else 1
    path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "guesses.db"
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=10)) as db, db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS player_handles (
                session TEXT PRIMARY KEY, salt INTEGER NOT NULL DEFAULT 0
            )
        """)
        db.execute("""
            INSERT INTO player_handles (session, salt) VALUES (?, 1)
            ON CONFLICT (session) DO UPDATE SET salt = player_handles.salt + 1
        """, (session,))
        row = db.execute("SELECT salt FROM player_handles WHERE session = ?", (session,)).fetchone()
    return int(row[0]) if row else 1


def build_leaderboard(
    rows: list[tuple],
    salts: dict[str, int] | None = None,
    *,
    sort: str = "score",
    min_rounds: int = 1,
    me: str | None = None,
) -> dict:
    salt_map = salts or {}
    buckets: dict[str, dict] = {}
    for session, correct, lang, intended, perceived, *_ in rows:
        item = buckets.setdefault(session, {"hits": [], "matches": 0, "voices": 0, "langs": set()})
        ok = bool(correct)
        item["hits"].append(ok)
        item["langs"].add(lang)
        heard = json.loads(perceived)
        for suspect, delivery in json.loads(intended).items():
            item["matches"] += int(heard.get(suspect) == delivery)
            item["voices"] += 1

    entries = []
    for session, stats in buckets.items():
        played = len(stats["hits"])
        solved = sum(stats["hits"])
        ear_rate = stats["matches"] / stats["voices"] if stats["voices"] else 0.0
        solved_rate = solved / played if played else 0.0
        streak = _best_streak(stats["hits"])
        langs = len(stats["langs"])
        points = solved * 100 + stats["matches"] * 35 + langs * 25 + streak * 20
        entries.append({
            "handle": handle_for(session, salt_map.get(session, 0)),
            "played": played,
            "solved": solved,
            "solved_pct": round(100 * solved_rate, 1),
            "matches": stats["matches"],
            "voices": stats["voices"],
            "ear_pct": round(100 * ear_rate, 1),
            "streak": streak,
            "languages": langs,
            "points": points,
            "tier": rank_tier(solved_rate, ear_rate, played),
            "is_you": bool(me and session == me),
        })

    eligible = [e for e in entries if e["played"] >= min_rounds]
    keys = {
        "score": lambda e: (-e["points"], -e["ear_pct"], -e["solved"], e["handle"]),
        "ear": lambda e: (-e["ear_pct"], -e["voices"], -e["solved"], e["handle"]),
        "solved": lambda e: (-e["solved"], -e["solved_pct"], -e["ear_pct"], e["handle"]),
        "streak": lambda e: (-e["streak"], -e["points"], e["handle"]),
        "languages": lambda e: (-e["languages"], -e["points"], e["handle"]),
    }
    eligible.sort(key=keys.get(sort, keys["score"]))
    ranked = [{**entry, "rank": idx} for idx, entry in enumerate(eligible, start=1)]
    you = next((entry for entry in ranked if entry["is_you"]), None)
    return {
        "sort": sort if sort in keys else "score",
        "min_rounds": min_rounds,
        "total_players": len(entries),
        "ranked_players": len(ranked),
        "entries": ranked[:50],
        "you": you,
        "your_handle": handle_for(me, salt_map.get(me, 0)) if me else None,
    }


@router.get("/api/leaderboard")
def leaderboard(
    response: Response,
    sort: str = Query(default="score", pattern="^(score|ear|solved|streak|languages)$"),
    min_rounds: int = Query(default=1, ge=1, le=24),
    me: UUID | None = None,
) -> dict:
    if me is None:
        response.headers["Cache-Control"] = "public, max-age=15, s-maxage=30, stale-while-revalidate=120"
        response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=30, stale-while-revalidate=120"
    else:
        response.headers["Cache-Control"] = "private, no-store"
    rows, salts = _load_rows_and_salts()
    return build_leaderboard(rows, salts, sort=sort, min_rounds=min_rounds, me=str(me) if me else None)


@router.post("/api/handle/reroll")
def reroll_handle(payload: RerollRequest) -> dict:
    global _handles_missing_until
    session = str(payload.session)
    salt = _bump_salt(session)
    _handles_missing_until = 0.0
    database.bump_read_epoch()
    return {"handle": handle_for(session, salt)}


@router.get("/ranks", include_in_schema=False)
def ranks_page() -> FileResponse:
    return FileResponse(ROOT / "web" / "ranks.html", headers={
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=600",
    })
