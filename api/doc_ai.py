"""Turn a photographed note into a Prism-verified neutral line for /duel using Sarvam Document AI."""

import base64
import binascii
import hashlib
import re
import tempfile
import threading
import time
import unicodedata
from pathlib import Path
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sarvamai import SarvamAI

from api.dictate import sign_sentence
from pipeline.case_services import prism_scores
from pipeline.gate import NEUTRALITY_LIMIT, emotional_max
from pipeline.paid import REQUEST_OPTIONS, PaidCalls, ServiceError

router = APIRouter()
_MARKUP = re.compile(r"[<>\[\]]")
_MAX_BYTES = 2_500_000
_POLL_SECONDS = 1.0
_MAX_POLLS = 20
_TERMINAL = {"completed", "partially_completed", "failed", "rejected"}
_rate_lock = threading.Lock()
_rate_hits: dict[str, list[float]] = {}
_RATE_LIMIT = 8
_MAGIC = {
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/jpeg": (b"\xff\xd8\xff",),
    "application/pdf": (b"%PDF-",),
}


class NoteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    image_b64: str = Field(min_length=16, max_length=3_400_000)
    mime: Literal["image/png", "image/jpeg", "application/pdf"]
    filename: str = Field(default="note", min_length=1, max_length=64)


def validate_note_bytes(raw: bytes, mime: str) -> None:
    if not raw or len(raw) > _MAX_BYTES:
        raise HTTPException(413, "Note image must be under 2.5 MB.")
    if not any(raw.startswith(sig) for sig in _MAGIC[mime]):
        raise HTTPException(400, "Uploaded file does not match its declared PNG, JPEG, or PDF format.")


def _check_rate(ip: str) -> None:
    # ponytail: per-process sliding window keyed by salted IP hash; move to Redis/Edge limiter if scaling
    key = hashlib.sha256(f"docai-rl:{ip}".encode()).hexdigest()[:16]
    now = time.monotonic()
    with _rate_lock:
        recent = [t for t in _rate_hits.get(key, []) if now - t < 3600]
        if len(recent) >= _RATE_LIMIT:
            raise HTTPException(429, "Too many note scans from this connection. Try again in an hour.")
        recent.append(now)
        _rate_hits[key] = recent


def _blocks_to_text(results: Any) -> str:
    documents = getattr(results, "documents", None) or []
    parts: list[str] = []
    for doc in documents:
        for page in getattr(doc, "pages", None) or []:
            blocks = sorted(getattr(page, "blocks", None) or [], key=lambda b: getattr(b, "reading_order", 0) or 0)
            for block in blocks:
                text = (getattr(block, "text", None) or "").strip()
                if text:
                    parts.append(text)
    return " ".join(parts).strip()


def parse_note(calls: PaidCalls, raw: bytes, mime: str, filename: str) -> dict[str, Any]:
    """Run a Sarvam Document AI Parse job and wait for the extracted text."""
    digest = hashlib.sha256(raw).hexdigest()
    parameters = {"file_sha256": digest, "mime": mime, "language": "hi-IN", "output_format": "json"}

    def request(client: SarvamAI) -> dict[str, Any]:
        started = client.doc_ai.parse(
            file=[(filename, raw, mime)],
            language="hi-IN",
            output_format="json",
            content_type="mixed",
            auto_orient=True,
            request_options=REQUEST_OPTIONS,
        )
        status = started.status
        for _ in range(_MAX_POLLS):
            if status in _TERMINAL:
                break
            time.sleep(_POLL_SECONDS)
            status = client.doc_ai.get_status(started.job_id, run_id=started.run_id, request_options=REQUEST_OPTIONS).status
        if status not in {"completed", "partially_completed"}:
            raise ServiceError(f"Document AI parse job ended with status '{status}'.")
        results = client.doc_ai.get_results(started.job_id, format="json", run_id=started.run_id, request_options=REQUEST_OPTIONS)
        return {"job_id": started.job_id, "text": _blocks_to_text(results)}

    return calls.cached("doc_ai", parameters, request)


def process_note(raw: bytes, mime: str, filename: str) -> dict[str, Any]:
    cache_dir = Path(tempfile.gettempdir()) / "same-words-cache"
    calls = PaidCalls(cache_dir)
    try:
        parsed = parse_note(calls, raw, mime, filename)
    except ServiceError as exc:
        raise HTTPException(503, str(exc)) from None
    clean = unicodedata.normalize("NFC", " ".join(parsed["text"].split())).strip()
    if not 4 <= len(clean) <= 160 or _MARKUP.search(clean):
        raise HTTPException(400, "Could not extract one short clean sentence (4–160 characters). Try a closer photo.")
    try:
        scores = prism_scores(calls, clean, "Hindi")
    except ServiceError as exc:
        raise HTTPException(503, str(exc)) from None
    max_emotion = round(emotional_max(scores), 4)
    passed = max_emotion <= NEUTRALITY_LIMIT
    return {
        "text": clean,
        "max_emotion": max_emotion,
        "threshold": NEUTRALITY_LIMIT,
        "neutral_passed": passed,
        "scores": {k: round(float(v), 4) for k, v in scores.items()},
        "token": sign_sentence(clean) if passed else None,
    }


@router.post("/api/duel/note")
def note_endpoint(payload: NoteRequest, request: Request) -> dict[str, Any]:
    _check_rate(request.client.host if request.client else "unknown")
    try:
        raw = base64.b64decode(payload.image_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(400, "Invalid image encoding.") from None
    validate_note_bytes(raw, payload.mime)
    return process_note(raw, payload.mime, payload.filename)
