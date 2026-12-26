import base64
import io
import json
import wave
from types import SimpleNamespace
from uuid import uuid4

import numpy as np
import pytest
from fastapi import HTTPException

from api import duel


def _wav_b64(seconds: float = 2.0, amp: float = 0.25) -> str:
    t = np.linspace(0, seconds, int(16000 * seconds), endpoint=False)
    samples = (amp * np.sin(2 * np.pi * 220 * t) * 32767).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as dst:
        dst.setnchannels(1)
        dst.setsampwidth(2)
        dst.setframerate(16000)
        dst.writeframes(samples.tobytes())
    return base64.b64encode(buf.getvalue()).decode()


def test_duel_privacy_consent_delete_and_vote_flow(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    fake_ai = base64.b64decode(_wav_b64(1.8, 0.2))
    monkeypatch.setattr(duel, "_synthesize_duel_pair", lambda raw, s, e: (fake_ai, s))
    duel._rate_hits.clear()
    req = SimpleNamespace(client=SimpleNamespace(host="127.0.0.1"))
    sentence = duel.ALLOWED_SENTENCES[0]

    with pytest.raises(HTTPException) as exc:
        duel.create_duel(duel.DuelCreate(sentence=sentence, emotion="angry", consent=False, audio_b64=_wav_b64()), req)
    assert exc.value.status_code == 422
    with pytest.raises(HTTPException) as exc:
        duel.create_duel(duel.DuelCreate(sentence="not allowed", emotion="angry", consent=True, audio_b64=_wav_b64()), req)
    assert exc.value.status_code == 400
    with pytest.raises(HTTPException) as exc:
        duel.create_duel(duel.DuelCreate(sentence=sentence, emotion="angry", consent=True, audio_b64=_wav_b64(2.0, 0.0001)), req)
    assert exc.value.status_code == 400

    body = duel.create_duel(duel.DuelCreate(sentence=sentence, emotion="angry", consent=True, audio_b64=_wav_b64()), req)
    duel_id, token = body["duel_id"], body["delete_token"]

    encoded = json.dumps(duel.get_duel(duel_id))
    assert "human_side" not in encoded and "delete_token" not in encoded and "angry" not in encoded

    session = uuid4()
    voted = duel.vote_duel(duel_id, duel.DuelVote(session=session, tags={"A": "angry", "B": "sad"}, human_pick="A"))
    assert voted["emotion"] == "angry" and voted["human_side"] in ("A", "B")
    assert voted["stats"]["total_votes"] == 1

    with pytest.raises(HTTPException) as exc:
        duel.delete_duel(duel_id, "wrong")
    assert exc.value.status_code == 403
    assert duel.delete_duel(duel_id, token)["deleted"] is True
    with pytest.raises(HTTPException) as exc:
        duel.get_duel(duel_id)
    assert exc.value.status_code == 404


def test_read_setting_prefers_env_and_duel_uses_temp_cache(tmp_path, monkeypatch) -> None:
    from pipeline.config import DATA, read_setting

    monkeypatch.setenv("SAME_WORDS_TEST_VAR", "from-vercel-env")
    assert read_setting("SAME_WORDS_TEST_VAR") == "from-vercel-env"
    env_file = tmp_path / ".env"
    env_file.write_text("SAME_WORDS_TEST_VAR=from-file\n", encoding="utf-8")
    assert read_setting("SAME_WORDS_TEST_VAR", path=env_file) == "from-file"

    seen: dict[str, object] = {}
    ai_file = tmp_path / "ai.wav"
    ai_file.write_bytes(base64.b64decode(_wav_b64(1.2, 0.2)))

    class FakeRenderer:
        def render(self, sentence, emotion, speaker, lang):
            return ai_file

    monkeypatch.setattr(duel, "transcribe", lambda calls, path, lang: seen.setdefault("calls_cache", calls.cache) and duel.ALLOWED_SENTENCES[0])
    monkeypatch.setattr(duel, "configured_renderer", lambda backend, *, cache: seen.setdefault("tts_cache", cache) and FakeRenderer())
    raw = base64.b64decode(_wav_b64(1.2, 0.2))
    out, _ = duel._synthesize_duel_pair(raw, duel.ALLOWED_SENTENCES[0], "angry")
    assert out == ai_file.read_bytes()
    assert DATA / "cache" not in seen["calls_cache"].parents and seen["calls_cache"] != DATA / "cache"
    assert DATA / "cache" not in seen["tts_cache"].parents and seen["tts_cache"] != DATA / "cache"
