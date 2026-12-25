"""Controlled single-cue A/B perception probes derived deterministically from approved neutral clips."""

import hashlib
import io
import os
import sqlite3
import wave
from collections import OrderedDict
from contextlib import closing
from pathlib import Path
from typing import Literal
from uuid import UUID

import numpy as np
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict

from api import database as db
from api.game import AUDIO, available_cases, playable
from api.statistics import metric
from pipeline.config import DATA

router = APIRouter()
CUES = (
    ("pause", "+420 ms pause", "Which clip sounds more nervous?", "Inserted 420 ms silence at the quietest midpoint frame. Pitch, pace, and loudness stay unchanged."),
    ("loudness", "+4 dB loudness", "Which clip sounds angrier?", "Boosted gain by +4 dB with a -1 dBFS ceiling. Pitch, pace, and pauses stay unchanged."),
    ("faster", "1.14× tempo", "Which clip sounds more urgent?", "Resampled 1.14× faster (shortens duration and slightly raises pitch)."),
    ("slower", "0.86× tempo", "Which clip sounds sadder?", "Resampled 0.86× slower (lengthens duration and slightly lowers pitch)."),
)
CUE_MAP = {cue[0]: cue for cue in CUES}
_wav_cache: OrderedDict[tuple[str, str], bytes] = OrderedDict()
_MAX_CACHE = 32


class CueVote(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session: UUID
    pair_id: str
    picked: Literal["A", "B"]


def apply_cue(wav_bytes: bytes, cue_id: str) -> bytes:
    with wave.open(io.BytesIO(wav_bytes), "rb") as src:
        params = src.getparams()
        if params.sampwidth != 2 or params.nchannels not in (1, 2):
            raise ValueError("Unsupported WAV format.")
        pcm = np.frombuffer(src.readframes(params.nframes), dtype="<i2").astype(np.float32) / 32768.0
    if params.nchannels == 2:
        pcm = pcm.reshape(-1, 2).mean(axis=1)
    rate = params.framerate
    if cue_id == "pause":
        lo, hi = int(len(pcm) * 0.35), int(len(pcm) * 0.65)
        win = max(int(rate * 0.04), 1)
        segment = pcm[lo:hi]
        if len(segment) > win:
            energy = np.convolve(segment * segment, np.ones(win) / win, mode="valid")
            split = lo + int(np.argmin(energy)) + win // 2
        else:
            split = len(pcm) // 2
        gap = np.zeros(int(rate * 0.42), dtype=np.float32)
        out = np.concatenate([pcm[:split], gap, pcm[split:]])
    elif cue_id == "loudness":
        gain = 10 ** (4.0 / 20.0)
        peak = max(float(np.max(np.abs(pcm))), 1e-6)
        safe = min(gain, 0.89 / peak)
        out = pcm * safe
    elif cue_id in ("faster", "slower"):
        factor = 1.14 if cue_id == "faster" else 0.86
        new_len = max(round(len(pcm) / factor), 1)
        out = np.interp(np.linspace(0, len(pcm) - 1, new_len), np.arange(len(pcm)), pcm).astype(np.float32)
    else:
        raise ValueError(f"Unknown cue: {cue_id}")
    clipped = np.clip(out, -0.99, 0.99)
    encoded = (clipped * 32767.0).astype("<i2").tobytes()
    buf = io.BytesIO()
    with wave.open(buf, "wb") as dst:
        dst.setnchannels(1)
        dst.setsampwidth(2)
        dst.setframerate(rate)
        dst.writeframes(encoded)
    return buf.getvalue()


def _neutral_pairs() -> list[dict]:
    pairs: list[dict] = []
    for entry in available_cases():
        case = entry["case"]
        if case.get("lang") != "hi-IN" or not playable(entry, AUDIO):
            continue
        neutral = next((s for s in case.get("suspects", []) if s.get("delivery") == "neutral"), None)
        if not neutral:
            continue
        filename = entry["audio"][neutral["id"]]["file"]
        for cue_id, *_ in CUES:
            pairs.append({
                "pair_id": f"{case['id']}:{cue_id}",
                "case_id": case["id"],
                "cue_id": cue_id,
                "file": filename,
                "sentence": case["sentence"],
                "lang": case["lang"],
            })
        if len(pairs) >= len(CUES) * 3:
            break
    return pairs


def _edited_side(session: str, pair_id: str) -> Literal["A", "B"]:
    digest = hashlib.sha256(f"cue:{session}:{pair_id}".encode()).digest()
    return "A" if digest[0] % 2 == 0 else "B"


def _store_vote(session: str, pair_id: str, cue_id: str, picked: str, chose_edited: bool) -> tuple[str, bool]:
    if db.connection_url():
        with db.connect() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS same_words.cue_votes (
                    session text NOT NULL, pair_id text NOT NULL, cue_id text NOT NULL,
                    picked text NOT NULL, chose_edited boolean NOT NULL,
                    recorded_at timestamptz DEFAULT now(), PRIMARY KEY (session, pair_id)
                )
            """)
            conn.execute("""
                INSERT INTO same_words.cue_votes (session, pair_id, cue_id, picked, chose_edited)
                VALUES (%s,%s,%s,%s,%s) ON CONFLICT (session, pair_id) DO NOTHING
            """, (session, pair_id, cue_id, picked, chose_edited))
            row = conn.execute(
                "SELECT picked, chose_edited FROM same_words.cue_votes WHERE session = %s AND pair_id = %s",
                (session, pair_id),
            ).fetchone()
            return str(row[0]), bool(row[1])
    path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "cues.db"
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=10)) as conn, conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS cue_votes (
                session TEXT NOT NULL, pair_id TEXT NOT NULL, cue_id TEXT NOT NULL,
                picked TEXT NOT NULL, chose_edited INTEGER NOT NULL,
                recorded_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (session, pair_id)
            )
        """)
        conn.execute("""
            INSERT INTO cue_votes (session, pair_id, cue_id, picked, chose_edited)
            VALUES (?, ?, ?, ?, ?) ON CONFLICT (session, pair_id) DO NOTHING
        """, (session, pair_id, cue_id, picked, int(chose_edited)))
        row = conn.execute(
            "SELECT picked, chose_edited FROM cue_votes WHERE session = ? AND pair_id = ?",
            (session, pair_id),
        ).fetchone()
    return str(row[0]), bool(row[1])


def _read_votes() -> list[tuple[str, bool]]:
    if db.connection_url():
        with db.connect() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS same_words.cue_votes (
                    session text NOT NULL, pair_id text NOT NULL, cue_id text NOT NULL,
                    picked text NOT NULL, chose_edited boolean NOT NULL,
                    recorded_at timestamptz DEFAULT now(), PRIMARY KEY (session, pair_id)
                )
            """)
            return [(str(r[0]), bool(r[1])) for r in conn.execute("SELECT cue_id, chose_edited FROM same_words.cue_votes").fetchall()]
    path = Path(os.getenv("SAME_WORDS_STATE_DIR", DATA)) / "cues.db"
    if not path.is_file():
        return []
    with closing(sqlite3.connect(path)) as conn:
        exists = conn.execute("SELECT 1 FROM sqlite_master WHERE name='cue_votes'").fetchone()
        if not exists:
            return []
        return [(str(r[0]), bool(r[1])) for r in conn.execute("SELECT cue_id, chose_edited FROM cue_votes").fetchall()]


def summarise_cues(rows: list[tuple[str, bool]]) -> dict:
    buckets = {cid: [0, 0] for cid, *_ in CUES}
    for cue_id, chose_edited in rows:
        if cue_id in buckets:
            buckets[cue_id][1] += 1
            buckets[cue_id][0] += int(chose_edited)
    return {
        "total_votes": sum(v[1] for v in buckets.values()),
        "cues": [
            {"id": cid, "label": label, "question": question, "description": desc, **metric(*buckets[cid])}
            for cid, label, question, desc in CUES
        ],
    }


@router.get("/api/cues/next")
def next_cue(session: UUID, case_id: str | None = Query(default=None, pattern=r"^c\d{2}$")) -> dict:
    pairs = _neutral_pairs()
    if not pairs:
        raise HTTPException(404, "No neutral cue pairs available.")
    pool = [p for p in pairs if p["case_id"] == case_id] if case_id else pairs
    if not pool:
        pool = pairs
    idx = hashlib.sha256(f"pick:{session}:{case_id or ''}".encode()).digest()[0] % len(pool)
    pair = pool[idx]
    _, _, question, _ = CUE_MAP[pair["cue_id"]]
    return {
        "pair_id": pair["pair_id"],
        "question": question,
        "sentence": pair["sentence"],
        "lang": pair["lang"],
        "clip_a_url": f"/api/cues/audio/{pair['pair_id']}/A?s={session}",
        "clip_b_url": f"/api/cues/audio/{pair['pair_id']}/B?s={session}",
    }


@router.get("/api/cues/audio/{pair_id}/{side}")
def cue_audio(pair_id: str, side: Literal["A", "B"], s: UUID) -> Response:
    pair = next((p for p in _neutral_pairs() if p["pair_id"] == pair_id), None)
    if not pair:
        raise HTTPException(404, "Cue clip not found.")
    edited = _edited_side(str(s), pair_id)
    variant = pair["cue_id"] if side == edited else "raw"
    key = (pair["file"], variant)
    if key in _wav_cache:
        _wav_cache.move_to_end(key)
        wav = _wav_cache[key]
    else:
        raw = db.audio_bytes(pair["file"]) if db.connection_url() else (AUDIO / pair["file"]).read_bytes()
        wav = raw if variant == "raw" else apply_cue(raw, variant)
        _wav_cache[key] = wav
        if len(_wav_cache) > _MAX_CACHE:
            _wav_cache.popitem(last=False)
    return Response(wav, media_type="audio/wav", headers={"Cache-Control": "private, max-age=3600"})


@router.post("/api/cues/vote")
def vote_cue(payload: CueVote) -> dict:
    pair = next((p for p in _neutral_pairs() if p["pair_id"] == payload.pair_id), None)
    if not pair:
        raise HTTPException(404, "Cue pair not found.")
    edited = _edited_side(str(payload.session), payload.pair_id)
    picked, chose_edited = _store_vote(str(payload.session), payload.pair_id, pair["cue_id"], payload.picked, payload.picked == edited)
    _, label, question, desc = CUE_MAP[pair["cue_id"]]
    return {
        "pair_id": payload.pair_id, "picked": picked, "edited_side": edited, "chose_edited": chose_edited,
        "cue_id": pair["cue_id"], "label": label, "question": question, "description": desc,
        "stats": summarise_cues(_read_votes()),
    }


@router.get("/api/cues/stats")
def cue_stats() -> dict:
    return summarise_cues(_read_votes())
