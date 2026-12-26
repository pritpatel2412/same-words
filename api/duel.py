"""Human vs. Bulbul blind duel: explicit consent, delete token, 7-day expiry, no pre-vote leaks."""

import base64
import binascii
import hashlib
import io
import json
import secrets
import tempfile
import threading
import time
import wave
from pathlib import Path
from typing import Literal
from uuid import UUID

import numpy as np
from fastapi import APIRouter, Header, HTTPException, Request
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, ConfigDict, Field

from api import duel_store as store
from api.dictate import verify_dictated_sentence
from pipeline.cases import SPEAKERS
from pipeline.config import DATA, ROOT
from pipeline.paid import PaidCalls, ServiceError
from pipeline.render import RenderError, configured_renderer
from pipeline.verify import transcribe, word_error_rate

router = APIRouter()
router.add_api_route("/api/duel/stats", store.load_stats, methods=["GET"], name="duel_stats")
ALLOWED_SENTENCES = tuple(json.loads((DATA / "prism_examples.json").read_text(encoding="utf-8"))["neutral"][:5])
DUEL_EMOTIONS = ("happy", "sad", "afraid", "angry")
MAX_WAV_BYTES = 512_000
EXPIRY_DAYS = 7
WER_DUEL_LIMIT = 0.35
_rate_lock = threading.Lock()
_rate_hits: dict[str, list[float]] = {}
_RATE_LIMIT = 5


class DuelCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sentence: str
    emotion: Literal["happy", "sad", "afraid", "angry"]
    consent: bool
    audio_b64: str = Field(min_length=40, max_length=700_000)
    custom_token: str | None = Field(default=None, max_length=128)


class DuelVote(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session: UUID
    tags: dict[Literal["A", "B"], Literal["neutral", "happy", "sad", "afraid", "angry"]]
    human_pick: Literal["A", "B"]


def validate_pcm_wav(raw: bytes) -> float:
    if len(raw) > MAX_WAV_BYTES:
        raise HTTPException(413, "Recording is too large (max 512 KB).")
    try:
        with wave.open(io.BytesIO(raw), "rb") as wav:
            ch, width, rate, frames = wav.getnchannels(), wav.getsampwidth(), wav.getframerate(), wav.getnframes()
            data = wav.readframes(frames)
    except (EOFError, wave.Error):
        raise HTTPException(400, "Upload must be a valid 16-bit PCM WAV recording.") from None
    if width != 2 or ch not in (1, 2) or frames <= 0 or rate < 8000:
        raise HTTPException(400, "Recording must be 16-bit PCM WAV (8 kHz+).")
    duration = frames / rate
    if not 1.0 <= duration <= 12.0:
        raise HTTPException(400, f"Recording must be 1–12 seconds (got {duration:.1f}s).")
    pcm = np.frombuffer(data, dtype="<i2").astype(np.float32) / 32768.0
    if not np.isfinite(pcm).all() or float(np.max(np.abs(pcm))) < 0.005:
        raise HTTPException(400, "Recording sounds silent. Speak closer to the mic and retry.")
    if float(np.count_nonzero(np.abs(pcm) >= 0.9999)) / max(pcm.size, 1) >= 0.01:
        raise HTTPException(400, "Recording is clipped. Lower mic volume slightly and retry.")
    return round(duration, 2)


def _check_rate(ip: str) -> None:
    # ponytail: per-process sliding window keyed by salted IP hash; move to Redis/Edge limiter if scaling
    key = hashlib.sha256(f"duel-rl:{ip}".encode()).hexdigest()[:16]
    now = time.monotonic()
    with _rate_lock:
        recent = [t for t in _rate_hits.get(key, []) if now - t < 3600]
        if len(recent) >= _RATE_LIMIT:
            raise HTTPException(429, "Too many duels created from this connection. Try again in an hour.")
        recent.append(now)
        _rate_hits[key] = recent


def _synthesize_duel_pair(human_wav: bytes, sentence: str, emotion: str) -> tuple[bytes, str]:
    cache_dir = Path(tempfile.gettempdir()) / "same-words-cache"
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(human_wav)
        tmp_path = Path(tmp.name)
    try:
        try:
            transcript = transcribe(PaidCalls(cache_dir), tmp_path, "hi-IN")
        except ServiceError as exc:
            raise HTTPException(503, str(exc)) from None
        if word_error_rate(sentence, transcript) > WER_DUEL_LIMIT:
            raise HTTPException(400, f"Words did not match closely enough (heard: “{transcript}”). Please read the exact sentence.")
        try:
            ai_path = configured_renderer("expressive", cache=cache_dir).render(sentence, emotion, SPEAKERS[2], "hi-IN")
        except RenderError as exc:
            raise HTTPException(503, f"Voice synthesis unavailable: {exc}") from None
        return ai_path.read_bytes(), transcript
    finally:
        tmp_path.unlink(missing_ok=True)


@router.get("/api/duel/config")
def duel_config() -> dict:
    return {"sentences": list(ALLOWED_SENTENCES), "emotions": list(DUEL_EMOTIONS), "expiry_days": EXPIRY_DAYS, "stats": store.load_stats()}


@router.post("/api/duel/create")
def create_duel(payload: DuelCreate, request: Request) -> dict:
    if not payload.consent:
        raise HTTPException(422, "Explicit consent is required to store an anonymous voice clip.")
    if payload.sentence not in ALLOWED_SENTENCES and not verify_dictated_sentence(payload.sentence, payload.custom_token):
        raise HTTPException(400, "Choose a preset neutral line or dictate one verified by Prism.")
    _check_rate(request.client.host if request.client else "unknown")
    try:
        raw = base64.b64decode(payload.audio_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(400, "Invalid audio encoding.") from None
    duration = validate_pcm_wav(raw)
    ai_wav, transcript = _synthesize_duel_pair(raw, payload.sentence, payload.emotion)
    duel_id = secrets.token_urlsafe(8).replace("-", "x").replace("_", "y")
    delete_token = secrets.token_urlsafe(24)
    now = time.time()
    store.save_duel({
        "id": duel_id, "sentence": payload.sentence, "emotion": payload.emotion,
        "human_side": secrets.choice(("A", "B")), "human_wav": raw, "ai_wav": ai_wav,
        "delete_hash": hashlib.sha256(delete_token.encode()).hexdigest(),
        "created_at": now, "expires_at": now + EXPIRY_DAYS * 86400,
    })
    return {
        "duel_id": duel_id, "share_url": f"/duel?id={duel_id}",
        "delete_token": delete_token, "duration_s": duration,
        "transcript": transcript, "expires_in_days": EXPIRY_DAYS,
    }


@router.get("/api/duel/{duel_id}")
def get_duel(duel_id: str) -> dict:
    duel = store.get_duel(duel_id)
    return {
        "duel_id": duel["id"], "sentence": duel["sentence"],
        "clip_a_url": f"/api/duel/{duel['id']}/audio/A",
        "clip_b_url": f"/api/duel/{duel['id']}/audio/B",
        "expires_at": int(duel["expires_at"]), "stats": store.load_stats(),
    }


@router.get("/api/duel/{duel_id}/audio/{side}")
def duel_audio(duel_id: str, side: Literal["A", "B"]) -> Response:
    duel = store.get_duel(duel_id)
    blob = duel["human_wav"] if side == duel["human_side"] else duel["ai_wav"]
    return Response(bytes(blob), media_type="audio/wav", headers={"Cache-Control": "private, no-store"})


@router.post("/api/duel/{duel_id}/vote")
def vote_duel(duel_id: str, payload: DuelVote) -> dict:
    if set(payload.tags) != {"A", "B"}:
        raise HTTPException(422, "Tag both clip A and clip B.")
    duel = store.get_duel(duel_id)
    h_side = duel["human_side"]
    a_side = "B" if h_side == "A" else "A"
    vals = (
        str(payload.session), duel_id, payload.human_pick, payload.tags["A"], payload.tags["B"],
        int(payload.tags[h_side] == duel["emotion"]), int(payload.tags[a_side] == duel["emotion"]),
        int(payload.human_pick == h_side), time.time(),
    )
    saved = store.save_vote(vals)
    return {
        "duel_id": duel_id, "emotion": duel["emotion"], "human_side": h_side, "ai_side": a_side,
        "picked_human": saved[0], "tags": {"A": saved[1], "B": saved[2]},
        "human_hit": bool(saved[3]), "ai_hit": bool(saved[4]), "spotted_human": bool(saved[5]),
        "stats": store.load_stats(),
    }


@router.get("/api/duel/{duel_id}/results")
def duel_results(duel_id: str, response: Response, x_delete_token: str = Header(default="")) -> dict:
    response.headers["Cache-Control"] = "private, no-store"
    return store.owner_results(duel_id, x_delete_token)


@router.delete("/api/duel/{duel_id}")
def delete_duel(duel_id: str, x_delete_token: str = Header(default="")) -> dict:
    store.owner_results(duel_id, x_delete_token)
    store.remove_duel(duel_id)
    return {"deleted": True, "duel_id": duel_id}


@router.get("/duel", include_in_schema=False)
def duel_page() -> FileResponse:
    cache = "public, max-age=30, s-maxage=60, stale-while-revalidate=600"
    return FileResponse(ROOT / "web" / "duel.html", headers={"Cache-Control": cache})
