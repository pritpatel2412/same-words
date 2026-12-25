import base64
import io
import wave
from pathlib import Path
from unittest.mock import Mock

import pytest
from sarvamai.core.api_error import ApiError
from sarvamai.types import TextToSpeechResponse

from pipeline.render import (
    ExpressiveBackend,
    FlashBackend,
    Renderer,
    RenderError,
    SarvamSpeech,
)


@pytest.fixture
def wav_response() -> TextToSpeechResponse:
    stream = io.BytesIO()
    with wave.open(stream, "wb") as audio:
        audio.setparams((1, 2, 22050, 0, "NONE", "not compressed"))
        audio.writeframes(b"\x01\x00" * 100)
    return TextToSpeechResponse(audios=[base64.b64encode(stream.getvalue()).decode()])


def test_cache_tracks_actual_request_and_reuses_nfc(tmp_path: Path, wav_response: TextToSpeechResponse) -> None:
    synthesize = Mock(return_value=wav_response)
    renderer = Renderer(ExpressiveBackend("test-expressive"), cache=tmp_path, synthesize=synthesize)
    first = renderer.render("Cafe\u0301", "afraid", "speaker-a", "en-IN")
    assert renderer.render("Café", "afraid", "speaker-a", "en-IN") == first
    synthesize.assert_called_once_with({
        "model": "test-expressive", "text": "<fear>Café", "speaker": "speaker-a",
        "language_code": "en-IN", "output_audio_codec": "wav",
    })
    alternatives = [
        renderer.render("Café", "sad", "speaker-a", "en-IN"),
        renderer.render("Café", "afraid", "speaker-b", "en-IN"),
        renderer.render("Café", "afraid", "speaker-a", "hi-IN"),
        renderer.render("Coffee", "afraid", "speaker-a", "en-IN"),
        Renderer(ExpressiveBackend("another-model"), cache=tmp_path, synthesize=synthesize)
        .render("Café", "afraid", "speaker-a", "en-IN"),
    ]
    assert len({first, *alternatives}) == 6


def test_flash_uses_prosody_and_recovers_a_partial_cache(
    tmp_path: Path, wav_response: TextToSpeechResponse
) -> None:
    synthesize = Mock(return_value=wav_response)
    renderer = Renderer(FlashBackend(), cache=tmp_path, synthesize=synthesize)
    path = renderer.render("Same words.", "happy", "speaker-a", "en-IN")
    path.write_bytes(b"RIFF")
    assert renderer.render("Same words.", "happy", "speaker-a", "en-IN") == path
    assert synthesize.call_count == 2
    request = synthesize.call_args.args[0]
    assert request["text"] == "Same words."
    assert request["pace"] > 1
    assert request["pitch"] > 0
    assert path.read_bytes() == base64.b64decode(wav_response.audios[0])


@pytest.mark.parametrize("audio", [[], ["???"], ["aW52YWxpZA=="]])
def test_invalid_audio_does_not_poison_cache(tmp_path: Path, audio: list[str]) -> None:
    synthesize = Mock(return_value=TextToSpeechResponse(audios=audio))
    renderer = Renderer(FlashBackend(), cache=tmp_path, synthesize=synthesize)
    with pytest.raises(RenderError):
        renderer.render("Same words.", "neutral", "speaker-a", "en-IN")
    assert list(tmp_path.iterdir()) == []


def test_invalid_request_does_not_spend_api_credit(tmp_path: Path) -> None:
    synthesize = Mock()
    renderer = Renderer(ExpressiveBackend("test-expressive"), cache=tmp_path, synthesize=synthesize)
    for text, delivery in [("x" * 500, "happy"), ("<happy>Words", "neutral"), ("", "neutral"),
                           ("Words", "unknown")]:
        with pytest.raises(RenderError):
            renderer.render(text, delivery, "speaker-a", "en-IN")
    synthesize.assert_not_called()


def test_api_errors_surface_status_without_the_raw_body() -> None:
    synthesize = SarvamSpeech()
    synthesize.client = Mock()
    convert = synthesize.client.text_to_speech.convert
    convert.side_effect = ApiError(status_code=422, body="private provider diagnostics")
    with pytest.raises(RenderError, match="HTTP 422") as exc:
        synthesize({"text": "Same words."})
    assert "private provider diagnostics" not in str(exc.value)
    assert convert.call_args.kwargs["request_options"]["max_retries"] == 3
