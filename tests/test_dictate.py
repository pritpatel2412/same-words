import base64
import io
import wave
from types import SimpleNamespace

import numpy as np
import pytest
from fastapi import HTTPException

from api import dictate, duel


def _wav_bytes(seconds: float = 1.5, amp: float = 0.25) -> bytes:
    t = np.linspace(0, seconds, int(16000 * seconds), endpoint=False)
    samples = (amp * np.sin(2 * np.pi * 220 * t) * 32767).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as dst:
        dst.setnchannels(1)
        dst.setsampwidth(2)
        dst.setframerate(16000)
        dst.writeframes(samples.tobytes())
    return buf.getvalue()


def test_dictate_neutral_pass_reject_and_duel_token(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("SARVAM_API_KEY", "test-only-key")
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    neutral_line = "किताब मेज़ के कोने पर रखी है।"
    raw = _wav_bytes()

    monkeypatch.setattr(dictate, "dictate_audio", lambda calls, path, lang: {"text": neutral_line, "transcript": "उह किताब मेज़", "degraded": None})
    monkeypatch.setattr(dictate, "prism_scores", lambda calls, text, lang: {"neutral": 0.94, "happy": 0.02, "sad": 0.02, "afraid": 0.01, "angry": 0.01})
    passed = dictate.process_dictation(raw)
    assert passed["neutral_passed"] is True
    assert passed["text"] == neutral_line
    assert passed["max_emotion"] == 0.02
    assert passed["token"]
    assert dictate.verify_dictated_sentence(neutral_line, passed["token"]) is True
    assert dictate.verify_dictated_sentence("अलग वाक्य यहाँ है।", passed["token"]) is False
    assert dictate.verify_dictated_sentence(neutral_line, "bad-token") is False

    monkeypatch.setattr(dictate, "prism_scores", lambda calls, text, lang: {"neutral": 0.05, "happy": 0.02, "sad": 0.02, "afraid": 0.01, "angry": 0.90})
    rejected = dictate.process_dictation(raw)
    assert rejected["neutral_passed"] is False
    assert rejected["token"] is None

    # /api/duel/create accepts the verified custom line with its HMAC token and rejects without it.
    duel._rate_hits.clear()
    monkeypatch.setattr(duel, "_synthesize_duel_pair", lambda wav, s, e: (raw, s))
    req = SimpleNamespace(client=SimpleNamespace(host="127.0.0.1"))
    b64 = base64.b64encode(raw).decode()
    with pytest.raises(HTTPException) as exc:
        duel.create_duel(duel.DuelCreate(sentence=neutral_line, emotion="sad", consent=True, audio_b64=b64), req)
    assert exc.value.status_code == 400
    created = duel.create_duel(duel.DuelCreate(sentence=neutral_line, emotion="sad", consent=True, audio_b64=b64, custom_token=passed["token"]), req)
    assert created["duel_id"]
