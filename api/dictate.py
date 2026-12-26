"""Dictate a custom neutral Hindi line for /duel: Dictate cleans speech, Prism gates neutrality."""

import base64
import binascii
import hashlib
import hmac
import re
import tempfile
import threading
import time
import unicodedata
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sarvamai import SarvamAI

from pipeline.case_services import prism_scores
from pipeline.config import read_setting
from pipeline.gate import NEUTRALITY_LIMIT, emotional_max
from pipeline.paid import REQUEST_OPTIONS, PaidCalls, ServiceError

router = APIRouter()
_MARKUP = re.compile(r"[<>\[\]]")
_rate_lock = threading.Lock()
_rate_hits: dict[str, list[float]] = {}
_RATE_LIMIT = 10


class DictateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    audio_b64: str = Field(min_length=40, max_length=700_000)


def _token_key() -> bytes:
    secret = read_setting("SARVAM_API_KEY")
    if not secret:
        raise HTTPException(503, "Dictate is unavailable (missing SARVAM_API_KEY).")
    return hashlib.sha256(f"sw-dictate:{secret}".encode()).digest()


def sign_sentence(sentence: str) -> str:
    clean = unicodedata.normalize("NFC", sentence).strip()
    return hmac.new(_token_key(), clean.encode("utf-8"), hashlib.sha256).hexdigest()


def verify_dictated_sentence(sentence: str, token: str | None) -> bool:
    if not token or not read_setting("SARVAM_API_KEY"):
        return False
    clean = unicodedata.normalize("NFC", sentence).strip()
    if not 4 <= len(clean) <= 160 or _MARKUP.search(clean):
        return False
    return hmac.compare_digest(sign_sentence(clean), token)


def _check_rate(ip: str) -> None:
    # ponytail: per-process sliding window keyed by salted IP hash; move to Redis/Edge limiter if scaling
    key = hashlib.sha256(f"dictate-rl:{ip}".encode()).hexdigest()[:16]
    now = time.monotonic()
    with _rate_lock:
        recent = [t for t in _rate_hits.get(key, []) if now - t < 3600]
        if len(recent) >= _RATE_LIMIT:
            raise HTTPException(429, "Too many dictated lines from this connection. Try again in an hour.")
        recent.append(now)
        _rate_hits[key] = recent


def dictate_audio(calls: PaidCalls, wav_path: Path, language_code: str = "hi-IN") -> dict[str, Any]:
    """Call Sarvam Dictate on a short recording (<=30s) to produce clean, punctuated text."""
    digest = hashlib.sha256(wav_path.read_bytes()).hexdigest()
    parameters = {"audio_sha256": digest, "language_code": language_code, "mode": "transcribe"}

    def request(client: SarvamAI) -> dict[str, Any]:
        with wav_path.open("rb") as audio:
            response = client.dictate.transcribe(
                file=(wav_path.name, audio, "audio/wav"),
                language_code=language_code,
                mode="transcribe",
                request_options=REQUEST_OPTIONS,
            )
        return {
            "text": (response.text or response.transcript or "").strip(),
            "transcript": (response.transcript or "").strip(),
            "degraded": response.degraded,
        }

    return calls.cached("dictate", parameters, request)


def process_dictation(raw: bytes) -> dict[str, Any]:
    cache_dir = Path(tempfile.gettempdir()) / "same-words-cache"
    calls = PaidCalls(cache_dir)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(raw)
        tmp_path = Path(tmp.name)
    try:
        try:
            result = dictate_audio(calls, tmp_path, "hi-IN")
        except ServiceError as exc:
            raise HTTPException(503, str(exc)) from None
        clean = unicodedata.normalize("NFC", result["text"]).strip()
        if not 4 <= len(clean) <= 160 or _MARKUP.search(clean):
            raise HTTPException(400, "Could not hear a clean short sentence (4–160 characters). Try speaking clearly.")
        try:
            scores = prism_scores(calls, clean, "Hindi")
        except ServiceError as exc:
            raise HTTPException(503, str(exc)) from None
    finally:
        tmp_path.unlink(missing_ok=True)
    max_emotion = round(emotional_max(scores), 4)
    passed = max_emotion <= NEUTRALITY_LIMIT
    return {
        "text": clean,
        "transcript": result["transcript"],
        "degraded": result.get("degraded"),
        "max_emotion": max_emotion,
        "threshold": NEUTRALITY_LIMIT,
        "neutral_passed": passed,
        "scores": {k: round(float(v), 4) for k, v in scores.items()},
        "token": sign_sentence(clean) if passed else None,
    }


@router.post("/api/duel/dictate")
def dictate_endpoint(payload: DictateRequest, request: Request) -> dict[str, Any]:
    from api.duel import validate_pcm_wav

    _check_rate(request.client.host if request.client else "unknown")
    try:
        raw = base64.b64decode(payload.audio_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(400, "Invalid audio encoding.") from None
    validate_pcm_wav(raw)
    return process_dictation(raw)
