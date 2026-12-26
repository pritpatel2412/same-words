"""Duel storage adapter: SQLite locally, Neon Postgres when DATABASE_URL is configured."""

import hashlib
import hmac
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from fastapi import HTTPException

from api import database as db
from api.statistics import metric
from pipeline.config import DATA

PG_DDL = (
    """CREATE TABLE IF NOT EXISTS same_words.duels (
        id text PRIMARY KEY, sentence text NOT NULL, emotion text NOT NULL,
        human_side text NOT NULL, human_wav bytea NOT NULL, ai_wav bytea NOT NULL,
        delete_hash text NOT NULL, created_at double precision NOT NULL, expires_at double precision NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS same_words.duel_votes (
        session text NOT NULL, duel_id text NOT NULL, human_pick text NOT NULL,
        tag_a text NOT NULL, tag_b text NOT NULL,
        human_hit integer NOT NULL, ai_hit integer NOT NULL, spotted_human integer NOT NULL,
        recorded_at double precision NOT NULL, PRIMARY KEY (session, duel_id)
    )""",
)
KEYS = ("id", "sentence", "emotion", "human_side", "human_wav", "ai_wav", "delete_hash", "expires_at")


def _sqlite_path() -> Path:
    return Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "duels.db"


def _init_sqlite(conn: sqlite3.Connection) -> None:
    conn.execute("""CREATE TABLE IF NOT EXISTS duels (
        id TEXT PRIMARY KEY, sentence TEXT NOT NULL, emotion TEXT NOT NULL,
        human_side TEXT NOT NULL, human_wav BLOB NOT NULL, ai_wav BLOB NOT NULL,
        delete_hash TEXT NOT NULL, created_at REAL NOT NULL, expires_at REAL NOT NULL
    )""")
    conn.execute("""CREATE TABLE IF NOT EXISTS duel_votes (
        session TEXT NOT NULL, duel_id TEXT NOT NULL, human_pick TEXT NOT NULL,
        tag_a TEXT NOT NULL, tag_b TEXT NOT NULL,
        human_hit INTEGER NOT NULL, ai_hit INTEGER NOT NULL, spotted_human INTEGER NOT NULL,
        recorded_at REAL NOT NULL, PRIMARY KEY (session, duel_id)
    )""")
    now = time.time()
    conn.execute("DELETE FROM duel_votes WHERE duel_id IN (SELECT id FROM duels WHERE expires_at < ?)", (now,))
    conn.execute("DELETE FROM duels WHERE expires_at < ?", (now,))


def _init_pg(conn) -> None:
    for stmt in PG_DDL:
        conn.execute(stmt)
    now = time.time()
    conn.execute("DELETE FROM same_words.duel_votes WHERE duel_id IN (SELECT id FROM same_words.duels WHERE expires_at < %s)", (now,))
    conn.execute("DELETE FROM same_words.duels WHERE expires_at < %s", (now,))


def save_duel(duel: dict) -> None:
    vals = tuple(duel[k] for k in ("id", "sentence", "emotion", "human_side", "human_wav", "ai_wav", "delete_hash", "created_at", "expires_at"))
    if db.connection_url():
        with db.connect() as conn:
            _init_pg(conn)
            conn.execute("INSERT INTO same_words.duels VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)", vals)
        return
    with closing(sqlite3.connect(_sqlite_path(), timeout=10)) as conn, conn:
        _init_sqlite(conn)
        conn.execute("INSERT INTO duels VALUES (?,?,?,?,?,?,?,?,?)", vals)


def get_duel(duel_id: str) -> dict:
    if db.connection_url():
        with db.connect() as conn:
            _init_pg(conn)
            row = conn.execute(
                "SELECT id, sentence, emotion, human_side, human_wav, ai_wav, delete_hash, expires_at "
                "FROM same_words.duels WHERE id = %s",
                (duel_id,),
            ).fetchone()
    else:
        path = _sqlite_path()
        if not path.is_file():
            raise HTTPException(404, "Duel not found or expired.")
        with closing(sqlite3.connect(path, timeout=10)) as conn, conn:
            _init_sqlite(conn)
            row = conn.execute(
                "SELECT id, sentence, emotion, human_side, human_wav, ai_wav, delete_hash, expires_at "
                "FROM duels WHERE id = ?",
                (duel_id,),
            ).fetchone()
    if not row:
        raise HTTPException(404, "Duel not found or expired.")
    out = dict(zip(KEYS, row, strict=True))
    out["human_wav"] = bytes(out["human_wav"])
    out["ai_wav"] = bytes(out["ai_wav"])
    return out


def save_vote(vals: tuple) -> tuple:
    if db.connection_url():
        with db.connect() as conn:
            _init_pg(conn)
            conn.execute(
                "INSERT INTO same_words.duel_votes VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) "
                "ON CONFLICT (session, duel_id) DO NOTHING",
                vals,
            )
            return conn.execute(
                "SELECT human_pick, tag_a, tag_b, human_hit, ai_hit, spotted_human "
                "FROM same_words.duel_votes WHERE session = %s AND duel_id = %s",
                vals[:2],
            ).fetchone()
    with closing(sqlite3.connect(_sqlite_path(), timeout=10)) as conn, conn:
        _init_sqlite(conn)
        conn.execute("INSERT INTO duel_votes VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT (session, duel_id) DO NOTHING", vals)
        return conn.execute(
            "SELECT human_pick, tag_a, tag_b, human_hit, ai_hit, spotted_human "
            "FROM duel_votes WHERE session = ? AND duel_id = ?",
            vals[:2],
        ).fetchone()


def remove_duel(duel_id: str) -> None:
    if db.connection_url():
        with db.connect() as conn:
            conn.execute("DELETE FROM same_words.duel_votes WHERE duel_id = %s", (duel_id,))
            conn.execute("DELETE FROM same_words.duels WHERE id = %s", (duel_id,))
        return
    with closing(sqlite3.connect(_sqlite_path(), timeout=10)) as conn, conn:
        conn.execute("DELETE FROM duel_votes WHERE duel_id = ?", (duel_id,))
        conn.execute("DELETE FROM duels WHERE id = ?", (duel_id,))


def load_stats() -> dict:
    if db.connection_url():
        with db.connect() as conn:
            _init_pg(conn)
            duels = int(conn.execute("SELECT COUNT(*) FROM same_words.duels").fetchone()[0])
            votes = conn.execute("SELECT SUM(human_hit), SUM(ai_hit), SUM(spotted_human), COUNT(*) FROM same_words.duel_votes").fetchone()
    else:
        path = _sqlite_path()
        if not path.is_file():
            return {"total_duels": 0, "total_votes": 0, "human": metric(0, 0), "bulbul": metric(0, 0), "spotted_human": metric(0, 0)}
        with closing(sqlite3.connect(path, timeout=10)) as conn, conn:
            _init_sqlite(conn)
            duels = int(conn.execute("SELECT COUNT(*) FROM duels").fetchone()[0])
            votes = conn.execute("SELECT SUM(human_hit), SUM(ai_hit), SUM(spotted_human), COUNT(*) FROM duel_votes").fetchone()
    return {"total_duels": duels, **_vote_metrics(votes)}


def _vote_metrics(votes: tuple) -> dict:
    n = int(votes[3] or 0)
    return {
        "total_votes": n,
        "human": metric(int(votes[0] or 0), n),
        "bulbul": metric(int(votes[1] or 0), n),
        "spotted_human": metric(int(votes[2] or 0), n),
    }


def owner_results(duel_id: str, token: str) -> dict:
    """Use the creator's existing capability. Never load audio or individual votes."""
    query = """
        SELECT d.delete_hash, SUM(v.human_hit), SUM(v.ai_hit), SUM(v.spotted_human), COUNT(v.session)
        FROM {schema}duels d LEFT JOIN {schema}duel_votes v ON v.duel_id = d.id
        WHERE d.id = {param} GROUP BY d.id, d.delete_hash
    """
    if db.connection_url():
        with db.connect() as conn:
            _init_pg(conn)
            row = conn.execute(query.format(schema="same_words.", param="%s"), (duel_id,)).fetchone()
    else:
        path = _sqlite_path()
        if not path.is_file():
            raise HTTPException(404, "Duel not found or expired.")
        with closing(sqlite3.connect(path, timeout=10)) as conn, conn:
            _init_sqlite(conn)
            row = conn.execute(query.format(schema="", param="?"), (duel_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Duel not found or expired.")
    if not token or not hmac.compare_digest(hashlib.sha256(token.encode()).hexdigest(), row[0]):
        raise HTTPException(403, "Invalid creator token.")
    return _vote_metrics(row[1:])
