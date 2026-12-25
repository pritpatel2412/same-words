import io
import json
import wave
from uuid import uuid4

import numpy as np
import pytest
from pydantic import ValidationError

from api.cues import CueVote, _edited_side, _store_vote, apply_cue, summarise_cues


def _sine_wav(seconds: float = 2.0, rate: int = 16000) -> bytes:
    t = np.linspace(0, seconds, int(rate * seconds), endpoint=False)
    samples = (0.3 * np.sin(2 * np.pi * 220 * t) * 32767).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as dst:
        dst.setnchannels(1)
        dst.setsampwidth(2)
        dst.setframerate(rate)
        dst.writeframes(samples.tobytes())
    return buf.getvalue()


def test_apply_cue_produces_isolated_valid_wav_transforms() -> None:
    raw = _sine_wav(2.0, 16000)
    paused = apply_cue(raw, "pause")
    faster = apply_cue(raw, "faster")
    louder = apply_cue(raw, "loudness")
    with wave.open(io.BytesIO(paused)) as p, wave.open(io.BytesIO(faster)) as f, wave.open(io.BytesIO(louder)) as l_:
        assert abs(p.getnframes() / p.getframerate() - 2.42) < 0.02
        assert f.getnframes() < 32000
        assert l_.getnframes() == 32000


def test_first_vote_preserved_and_stats_computed(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    session = str(uuid4())
    first = _store_vote(session, "c01:pause", "pause", "A", True)
    retry = _store_vote(session, "c01:pause", "pause", "B", False)
    assert first == retry == ("A", True)
    summary = summarise_cues([("pause", True), ("pause", False), ("loudness", True)])
    assert summary["total_votes"] == 3
    pause = next(c for c in summary["cues"] if c["id"] == "pause")
    assert pause["hits"] == 1 and pause["n"] == 2 and pause["early"] is True
    assert "cue_id" not in json.dumps({"pair_id": "c01:pause", "side": _edited_side(session, "c01:pause")})


def test_cue_vote_rejects_extra_fields() -> None:
    with pytest.raises(ValidationError):
        CueVote(session=uuid4(), pair_id="c01:pause", picked="A", edited_side="B")
