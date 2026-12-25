from collections import Counter
from hashlib import sha256
from pathlib import Path
from unittest.mock import Mock

import pytest
from fastapi import HTTPException

from api import killtest as api
from pipeline.killtest import build_trial
from pipeline.trial import TrialStore, summarize


@pytest.fixture
def store(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> TrialStore:
    renderer = Mock()
    renderer.backend.model = "test-expressive"
    renderer.render.side_effect = lambda *request: Path(sha256(repr(request).encode()).hexdigest() + ".wav")
    trial = build_trial(renderer)
    (tmp_path / "manifest.json").write_text(trial.model_dump_json(), encoding="utf-8")
    capsys.readouterr()
    return TrialStore(tmp_path, tmp_path / "report.json")


def test_balanced_trial_and_opaque_progress(store: TrialStore) -> None:
    trial = store.trial
    assert len(trial.clips) == 30
    assert len(trial.listeners) == 3
    assert set(Counter(clip.delivery for clip in trial.clips.values()).values()) == {6}
    assert len({(clip.sentence, clip.speaker, clip.delivery) for clip in trial.clips.values()}) == 30
    for listener, order in trial.listeners.items():
        assert len(order) == 30
        assert set(order) == set(trial.clips)
        assert api.progress(store, listener) == {
            "clip_id": order[0], "answered": 0, "total": 30, "options": trial.deliveries
        }


def test_labels_are_ordered_persistent_and_idempotent(store: TrialStore) -> None:
    listener, order = next(iter(store.trial.listeners.items()))
    with pytest.raises(ValueError, match="current clip"):
        store.record(listener, order[1], "neutral")
    intended = store.trial.clips[order[0]].delivery
    payload = api.Label(clip_id=order[0], label=intended)
    assert api.label(payload, (store, listener))["clip_id"] == order[1]
    assert api.label(payload, (store, listener))["answered"] == 1
    other_label = next(value for value in store.trial.deliveries if value != intended)
    with pytest.raises(HTTPException, match="already has a saved label"):
        api.label(api.Label(clip_id=order[0], label=other_label), (store, listener))

    reopened = TrialStore(store.database.parent, store.report_path)
    report = reopened.save_report()
    assert report["n"] == report["correct"] == 1
    assert report["decision"] == "pending"
    assert report["by_delivery"][intended] == {"n": 1, "correct": 1, "accuracy": 1.0}
    assert report["by_delivery"][other_label] == {"n": 0, "correct": 0, "accuracy": None}


@pytest.mark.parametrize(("correct_counts", "decision"), [
    ([18, 18, 18, 0, 0], "continue"),
    ([11, 11, 11, 0, 0], "keep_separable"),
    ([11, 11, 10, 0, 0], "replan"),
])
def test_gate_uses_observed_labels(store: TrialStore, correct_counts: list[int], decision: str) -> None:
    trial = store.trial
    remaining = dict(zip(trial.deliveries, correct_counts, strict=True))
    rows = []
    for listener, order in trial.listeners.items():
        for clip_id in order:
            intended = trial.clips[clip_id].delivery
            label = intended
            if not remaining[intended]:
                label = next(value for value in trial.deliveries if value != intended)
            else:
                remaining[intended] -= 1
            rows.append((listener, clip_id, label))

    report = summarize(trial, rows)
    assert report["listeners_completed"] == 3
    assert report["n"] == 90
    assert report["decision"] == decision
