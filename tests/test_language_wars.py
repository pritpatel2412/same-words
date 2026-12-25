import json
import sqlite3
from contextlib import closing

from api import lab, language_wars
from pipeline.lab_snapshot import public_snapshot


def test_ranked_teams_share_rank_on_exact_ties() -> None:
    rounds = {"hi-IN": "c01", "gu-IN": "c11", "ta-IN": "c12", "bn-IN": "c14", "te-IN": "c15"}
    rows = {"c01": (4, 5), "c11": (8, 10), "c12": (4, 4), "c15": (1, 5)}
    result = language_wars.standings(rounds, rows)
    assert [(team["language"], team["rank"]) for team in result] == [
        ("gu-IN", 1), ("hi-IN", 1), ("te-IN", 3), ("ta-IN", None), ("bn-IN", None)
    ]
    assert result[-1]["solve"]["interval"] is None
    assert result[0]["solve"]["n"] == 10


def test_counts_only_the_requested_published_rounds(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    for filename, values in [
        ("review.db", [("c01", 1)] * 10),
        ("guesses.db", [("c01", 1), ("c01", 0), ("c11", 1), ("c02", 1)]),
    ]:
        with closing(sqlite3.connect(tmp_path / filename)) as conn, conn:
            conn.execute("CREATE TABLE game_guesses (case_id TEXT, correct INTEGER)")
            conn.executemany("INSERT INTO game_guesses VALUES (?, ?)", values)
    assert language_wars.read_counts(["c01", "c11"]) == {"c01": (1, 2), "c11": (1, 1)}


def test_cloud_snapshot_discards_calibration_sentences_and_trial_metadata() -> None:
    local = {
        "pipeline": {"cases": 1},
        "calibration": {"threshold": .3, "neutral_total": 1, "neutral_passed": 1, "emotional_total": 0,
                        "emotional_rejected": 0, "rows": [{"group": "neutral", "passed": True, "max_emotion": .1,
                                                           "scores": {"neutral": .9}, "sentence": "private"}]},
        "killtest": {"listeners_completed": 1, "listeners_expected": 3, "n": 1, "labels_expected": 3,
                     "correct": 1, "accuracy": 1, "decision": "pending",
                     "by_delivery": {"angry": {"n": 1, "correct": 1, "accuracy": 1, "key": "private"},
                                     "private": {}}},
    }
    payload = public_snapshot(local, "2026-12-25")
    assert payload["snapshot_date"] == "2026-12-25"
    assert payload["calibration"]["rows"][0]["scores"] == {"neutral": .9}
    assert payload["killtest"]["by_delivery"]["angry"]["correct"] == 1
    assert "private" not in json.dumps(payload)


def test_deployment_serves_labeled_evidence_without_private_files(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(lab, "DATA", tmp_path)
    monkeypatch.setattr(lab, "build_lab", lambda: {
        "pipeline": None, "calibration": None, "killtest": None, "chance": {"accuse": .3333},
    })
    (tmp_path / "lab_snapshot.json").write_text(json.dumps({
        "pipeline": {"cases": 24}, "calibration": None, "killtest": None, "snapshot_date": "2026-12-25",
    }), encoding="utf-8")
    payload = lab.lab_with_snapshot()
    assert payload["pipeline"]["cases"] == 24
    assert payload["snapshot_date"] == "2026-12-25"
    assert payload["chance"]["accuse"] == .3333
