"""Server-only access to the approved game archive and anonymous first guesses."""
import json
import os
import threading
import time
from collections.abc import Iterator
from contextlib import contextmanager
from typing import TYPE_CHECKING
from urllib.parse import urlsplit

import psycopg
from fastapi import HTTPException

from pipeline.config import read_setting

if TYPE_CHECKING:
    from api.game import Guess


def connection_url() -> str:
    if os.getenv("SAME_WORDS_REVIEW") == "1":
        return ""
    return os.environ.get("DATABASE_URL") or read_setting("DATABASE_URL")


def direct_url(url: str) -> str:
    host = urlsplit(url).hostname
    if host and host.endswith(".neon.tech"):
        return url.replace("@" + host, "@" + host.replace("-pooler.", "."), 1)
    return url


@contextmanager
def connect() -> Iterator[psycopg.Connection]:
    try:
        with psycopg.connect(connection_url(), connect_timeout=10, prepare_threshold=None) as conn:
            yield conn
    except psycopg.Error:
        raise HTTPException(503, "Game storage unavailable. Please retry.") from None


_lock = threading.Lock()
_catalogue: list[dict] = []
_expires = 0.0


def published() -> list[dict]:
    global _catalogue, _expires
    with _lock:
        if time.monotonic() >= _expires:
            with connect() as db:
                row = db.execute("SELECT contents FROM same_words.catalogue WHERE active").fetchone()
            _catalogue = [e for e in row[0] if e["approved"]] if row else []
            _expires = time.monotonic() + 45
        return _catalogue


def audio_bytes(name: str) -> bytes:
    with connect() as db:
        row = db.execute("SELECT wav FROM same_words.audio WHERE name = %s", (name,)).fetchone()
    if not row:
        raise HTTPException(404, "Voice clip not available.")
    return bytes(row[0])


def store_first(db: psycopg.Connection, values: tuple) -> tuple:
    db.execute("""
        INSERT INTO same_words.guesses
          (session, case_id, accused, perceived, correct, culprit, intended, speakers, language)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
        ON CONFLICT (session, case_id) DO NOTHING
    """, values)
    row = db.execute("""
        SELECT accused, perceived, correct, culprit, intended
        FROM same_words.guesses WHERE session = %s AND case_id = %s
    """, values[:2]).fetchone()
    if not row:
        raise HTTPException(503, "Please resubmit your guess.")
    return row


def guess_values(guess: "Guess", entry: dict) -> tuple:
    case = entry["case"]
    intended = {s["id"]: s["delivery"] for s in case["suspects"]}
    speakers = {s["id"]: s["speaker"] for s in case["suspects"]}
    return (
        str(guess.session), case["id"], guess.suspect, json.dumps(guess.perceived, sort_keys=True),
        guess.suspect == case["culprit"], case["culprit"], json.dumps(intended),
        json.dumps(speakers), case["lang"],
    )
