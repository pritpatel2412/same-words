import json
from hashlib import sha256
from pathlib import Path

import pytest

from api import database
from api.game import public_case
from pipeline.cases import assign_case
from pipeline.publish import release_files
from pipeline.schema import Draft


def test_review_never_contacts_production(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql://invalid/test")
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    assert not database.connection_url()


def test_upload_only_includes_checked_audio_and_strips_model_metadata(tmp_path: Path) -> None:
    scores = {"neutral": .8, "happy": .1, "sad": .04, "afraid": .03, "angry": .03}
    draft = Draft(title="पार्क की बेंच", story="किसी ने दादा की टोपी उठा ली।", sentence="टोपी बेंच के नीचे रखी थी।")
    case = assign_case(draft, scores, 0, 100).model_dump()
    clips = {}
    for suspect in "ABC":
        blob = suspect.encode()
        name = sha256(blob).hexdigest()[:32] + ".wav"
        (tmp_path / name).write_bytes(blob)
        clips[suspect] = {"file": name, "wer": 0, "features": {}, "transcript": "private-test"}
    path = tmp_path / "cases.json"
    entry = {"approved": True, "case": case, "audio": clips}
    path.write_text(json.dumps({"tts_model": "private-test", "cases": [entry, {"approved": False}]}))
    cases, audio = release_files(path, tmp_path)
    assert len(cases) == 1 and len(audio) == 3
    assert "private-test" not in json.dumps(cases)
    assert "culprit" not in public_case(cases[0])
    (tmp_path / name).write_bytes(b"changed")
    with pytest.raises(ValueError, match="changed"):
        release_files(path, tmp_path)
