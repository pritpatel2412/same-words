import base64
import binascii
import io
import json
import logging
import re
import unicodedata
import wave
from collections.abc import Callable
from dataclasses import dataclass
from functools import cached_property
from hashlib import sha256
from pathlib import Path
from typing import Any, Literal

from httpx import RequestError
from sarvamai import SarvamAI
from sarvamai.core.api_error import ApiError
from sarvamai.types import TextToSpeechResponse

from pipeline.config import DATA, read_setting, write_atomic

Backend = Literal["expressive", "flash"]
FLASH_MODEL = "bulbul:v4-flash"
CACHE = DATA / "cache" / "tts"
DELIVERIES = json.loads((DATA / "deliveries.json").read_text(encoding="utf-8"))
LOGGER = logging.getLogger(__name__)


class RenderError(RuntimeError):
    """A render could not produce a complete WAV."""


@dataclass(frozen=True)
class ExpressiveBackend:
    model: str

    def parameters(self, text: str, delivery: str) -> dict[str, Any]:
        tagged = DELIVERIES[delivery]["cue"] + text
        if len(tagged) > 500:
            raise RenderError("Expressive requests allow 500 characters including the cue.")
        return {"model": self.model, "text": tagged}


@dataclass(frozen=True)
class FlashBackend:
    model: str = FLASH_MODEL

    def parameters(self, text: str, delivery: str) -> dict[str, Any]:
        if len(text) > 2500:
            raise RenderError("Flash requests allow 2,500 characters.")
        return {"model": self.model, "text": text, **DELIVERIES[delivery]["flash"]}


class SarvamSpeech:
    @cached_property
    def client(self) -> SarvamAI:
        key = read_setting("SARVAM_API_KEY")
        if not key:
            raise RenderError("Set SARVAM_API_KEY in the project .env file.")
        return SarvamAI(api_subscription_key=key, timeout=90)

    def __call__(self, parameters: dict[str, Any]) -> TextToSpeechResponse:
        try:
            return self.client.text_to_speech.convert(
                **parameters, request_options={"max_retries": 3}
            )
        except ApiError as exc:
            status = exc.status_code
            hint = {
                400: " Check the configured voice, language, and request settings.",
                403: " Check the Sarvam key and its permissions.",
                422: " Check the request settings and your account’s model access.",
            }.get(status, "")
            raise RenderError(f"Sarvam TTS returned HTTP {status}.{hint}") from None
        except RequestError as exc:
            raise RenderError(f"Sarvam TTS request failed ({type(exc).__name__}).") from None


class Renderer:
    def __init__(
        self,
        backend: ExpressiveBackend | FlashBackend,
        *,
        cache: Path = CACHE,
        synthesize: Callable[[dict[str, Any]], TextToSpeechResponse] | None = None,
    ) -> None:
        self.backend = backend
        self.cache = cache
        self.synthesize = synthesize if synthesize is not None else SarvamSpeech()

    def render(self, text: str, delivery: str, speaker: str, lang: str) -> Path:
        text = unicodedata.normalize("NFC", text).strip()
        if not text or not speaker or not lang:
            raise RenderError("Text, speaker, and language are required.")
        if re.search(r"<[^>]+>|\[[A-Z]+\]", text):
            raise RenderError("Pass the spoken line without delivery cues or markup.")
        if delivery not in DELIVERIES:
            raise RenderError(f"Unknown delivery: {delivery}")

        request = {
            **self.backend.parameters(text, delivery),
            "speaker": speaker,
            "language_code": lang,
            "output_audio_codec": "wav",
        }
        encoded = json.dumps(request, sort_keys=True, ensure_ascii=False).encode("utf-8")
        destination = self.cache / f"{sha256(encoded).hexdigest()}.wav"
        if destination.is_file():
            if complete_wav(destination.read_bytes()):
                return destination
            LOGGER.warning("Refreshing an invalid cached WAV: %s", destination.name)

        response = self.synthesize(request)
        warnings = getattr(response, "warnings", None)
        if warnings:
            LOGGER.warning("Sarvam TTS warnings for request %s: %s", response.request_id, warnings)
        if len(response.audios) != 1:
            raise RenderError("Expected one WAV for a single Sarvam TTS input.")
        try:
            audio = base64.b64decode(response.audios[0], validate=True)
        except (binascii.Error, ValueError):
            raise RenderError("Sarvam TTS returned invalid base64 audio.") from None
        if not complete_wav(audio):
            raise RenderError("Sarvam TTS returned an invalid or incomplete WAV.")
        write_atomic(destination, audio)
        return destination


def complete_wav(audio: bytes) -> bool:
    try:
        with wave.open(io.BytesIO(audio), "rb") as wav:
            frames = wav.getnframes()
            expected = frames * wav.getsampwidth() * wav.getnchannels()
            return frames > 0 and len(wav.readframes(frames)) == expected
    except (EOFError, wave.Error):
        return False


def configured_renderer(backend: Backend = "expressive", *, cache: Path = CACHE) -> Renderer:
    if backend == "flash":
        return Renderer(FlashBackend(), cache=cache)
    model = read_setting("SARVAM_TTS_MODEL")
    if not model or model == FLASH_MODEL:
        raise RenderError("Set SARVAM_TTS_MODEL in .env to the model ID from your onboarding guide.")
    return Renderer(ExpressiveBackend(model), cache=cache)


def render(text: str, delivery: str, speaker: str, lang: str) -> Path:
    return configured_renderer().render(text, delivery, speaker, lang)
