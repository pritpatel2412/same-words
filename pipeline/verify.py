import re
import unicodedata
from hashlib import sha256
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf
from sarvamai import SarvamAI

from pipeline.paid import REQUEST_OPTIONS, PaidCalls

STT_MODEL = "saaras:v4"
WER_LIMIT = 0.25
CUES = re.compile(r"</?(?:happy|sad|angry|fear|confused|lust|whisper|shout)>|\[(?:LAUGH|CRY|SIGH|COUGH)\]")


def tokens(text: str) -> list[str]:
    text = unicodedata.normalize("NFC", CUES.sub(" ", text)).casefold()
    return "".join(
        " " if unicodedata.category(character).startswith("P")
        else "" if unicodedata.category(character) == "Cf"
        else character
        for character in text
    ).split()


def word_error_rate(sentence: str, transcript: str) -> float:
    reference = tokens(sentence)
    hypothesis = tokens(transcript)
    if not reference:
        raise ValueError("WER requires a non-empty reference sentence.")
    previous = list(range(len(hypothesis) + 1))
    for index, expected in enumerate(reference, 1):
        current = [index]
        for position, observed in enumerate(hypothesis, 1):
            current.append(min(previous[position] + 1, current[-1] + 1, previous[position - 1] + (expected != observed)))
        previous = current
    return previous[-1] / len(reference)


def read_audio(path: Path) -> tuple[np.ndarray, int]:
    samples, rate = sf.read(path, dtype="float32", always_2d=True)
    duration = len(samples) / rate
    if not 1 <= duration <= 12:
        raise ValueError(f"G4: duration {duration:.2f}s is outside 1–12s")
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise ValueError("G4: invalid or silent audio")
    if np.count_nonzero(np.abs(samples) >= 0.9999) / samples.size >= 0.001:
        raise ValueError("G4: clipped audio")
    return samples.mean(axis=1), rate


def transcribe(calls: PaidCalls, path: Path, lang: str) -> str:
    parameters = {"model": STT_MODEL, "mode": "verbatim", "language_code": lang}
    request_key = {**parameters, "audio_sha256": sha256(path.read_bytes()).hexdigest()}

    def request(client: SarvamAI) -> dict[str, Any]:
        with path.open("rb") as wav:
            response = client.speech_to_text.transcribe(file=wav, **parameters, request_options=REQUEST_OPTIONS)
        return {"transcript": response.transcript}

    return calls.cached("stt", request_key, request)["transcript"]
