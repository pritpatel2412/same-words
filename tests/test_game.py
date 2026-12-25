import json
import tarfile
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

import pytest
from pydantic import ValidationError

from api.game import Guess, available_cases, playable, public_case, record_guess
from pipeline.package_game import package


@pytest.fixture
def entry() -> dict:
    return {
        "approved": False,
        "case": {
            "id": "c01", "lang": "hi-IN", "title": "एक मामला", "story": "किताब कहीं रखी थी।",
            "sentence": "किताब मेज़ के पास थी।", "evidence": "गवाह ने गुस्सा सुना।", "culprit": "B",
            "target_delivery": "angry",
            "prism": {"neutral": 0.9},
            "suspects": [
                {"id": "A", "speaker": "a_test", "delivery": "neutral"},
                {"id": "B", "speaker": "b_test", "delivery": "angry"},
                {"id": "C", "speaker": "c_test", "delivery": "happy"},
            ],
        },
        "audio": {suspect: {"file": f"{index:032x}.wav", "features": {}} for index, suspect in enumerate("ABC")},
    }


def test_public_case_omits_reveal_and_renderer_fields(entry: dict) -> None:
    response = public_case(entry)
    assert set(response) == {"id", "lang", "title", "story", "scene", "sentence", "evidence", "options", "suspects"}
    assert all(set(suspect) == {"id", "audio_url", "portrait"} for suspect in response["suspects"])
    for hidden in ("culprit", "target_delivery", "prism", "features", "a_test"):
        assert hidden not in json.dumps(response)


def test_portraits_follow_voices_without_exposing_the_answer(entry: dict) -> None:
    before = public_case(entry)["suspects"]
    assert {person["portrait"] for person in before} == {0, 1, 2}
    first, second, _ = entry["case"]["suspects"]
    first["speaker"], second["speaker"] = second["speaker"], first["speaker"]
    rotated = public_case(entry)["suspects"]
    assert rotated[0]["portrait"] == before[1]["portrait"]
    assert rotated[1]["portrait"] == before[0]["portrait"]
    first["delivery"], second["delivery"] = second["delivery"], first["delivery"]
    entry["case"]["culprit"] = "A"
    assert public_case(entry)["suspects"] == rotated


def test_unapproved_cases_require_explicit_local_review(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, entry: dict
) -> None:
    catalogue = tmp_path / "cases.json"
    catalogue.write_text(json.dumps({"cases": [entry]}), encoding="utf-8")
    monkeypatch.delenv("SAME_WORDS_REVIEW", raising=False)
    assert not available_cases(catalogue)
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    assert available_cases(catalogue) == [entry]


def test_playable_requires_all_three_local_files(tmp_path: Path, entry: dict) -> None:
    assert not playable(entry, tmp_path)
    for clip in entry["audio"].values():
        (tmp_path / clip["file"]).write_bytes(b"fixture")
    assert playable(entry, tmp_path)
    del entry["audio"]["B"]
    assert not playable(entry, tmp_path)


def test_guess_requires_all_three_labels() -> None:
    with pytest.raises(ValidationError):
        Guess(session=uuid4(), case_id="c01", suspect="A", perceived={"A": "neutral"})


def test_first_guess_is_preserved_even_on_retry(tmp_path: Path, entry: dict) -> None:
    db = tmp_path / "guesses.db"
    guess = Guess(session=uuid4(), case_id="c01", suspect="A", perceived={"A": "neutral", "B": "angry", "C": "happy"})
    result = record_guess(db, guess, entry)
    assert result["culprit"] == "B"
    assert not result["correct"]
    assert result["matched"] == 3
    corrected = guess.model_copy(update={"suspect": "B"})
    assert record_guess(db, corrected, entry) == result


def test_deployment_bundle_excludes_unapproved_assets(tmp_path: Path, entry: dict) -> None:
    catalogue = tmp_path / "cases.json"
    destination = tmp_path / "game.tar.gz"
    catalogue.write_text(json.dumps({"cases": [entry]}), encoding="utf-8")
    with pytest.raises(ValueError, match="No reviewed cases"):
        package(catalogue, tmp_path, destination)
    assert not destination.exists()

    clips = {}
    for suspect in "ABC":
        content = f"fixture-{suspect}".encode()
        name = f"{sha256(content).hexdigest()[:32]}.wav"
        (tmp_path / name).write_bytes(content)
        clips[suspect] = {"file": name}
    approved = {**entry, "approved": True, "audio": clips}
    omitted = {**entry, "audio": {"A": {"file": "f" * 32 + ".wav"}}}
    catalogue.write_text(json.dumps({"cases": [approved, omitted]}), encoding="utf-8")
    assert package(catalogue, tmp_path, destination) == 1
    with tarfile.open(destination) as archive:
        names = {f"audio/{clip['file']}" for clip in approved["audio"].values()}
        assert set(archive.getnames()) == {"cases.json", *names}
