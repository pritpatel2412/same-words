import json
from pathlib import Path

from api.lab import build_lab


def test_lab_aggregates_safely_and_strips_private_fields(tmp_path: Path) -> None:
    catalogue = {
        "tts_model": "secret-preview-id",
        "cases": [
            {
                "approved": True,
                "case": {
                    "id": "c01",
                    "lang": "hi-IN",
                    "culprit": "B",
                    "prism": {"neutral": 0.94, "happy": 0.02, "sad": 0.02, "afraid": 0.01, "angry": 0.01},
                    "suspects": [
                        {"id": "A", "speaker": "s1", "delivery": "neutral"},
                        {"id": "B", "speaker": "s2", "delivery": "angry"},
                        {"id": "C", "speaker": "s3", "delivery": "sad"},
                    ],
                },
                "audio": {
                    "A": {"file": "a.wav", "wer": 0.0, "features": {"duration_s": 2.0, "pause_ratio": 0.1, "rms_db": -16.0, "pitch_median_hz": 140.0, "pitch_range_semitones": 8.0}},
                    "B": {"file": "b.wav", "wer": 0.1, "features": {"duration_s": 3.0, "pause_ratio": 0.2, "rms_db": -12.0, "pitch_median_hz": 220.0, "pitch_range_semitones": 14.0}},
                    "C": {"file": "c.wav", "wer": 0.0, "features": {"duration_s": 2.5, "pause_ratio": 0.3, "rms_db": -18.0, "pitch_median_hz": 180.0, "pitch_range_semitones": 10.0}},
                },
            },
            {"approved": False, "case": {"id": "c99", "lang": "ta-IN", "culprit": "A"}, "audio": {}},
        ],
    }
    calibration = {
        "model": "sarvam-prism",
        "threshold": 0.3,
        "rows": [
            {"group": "neutral", "sentence": "एक", "scores": {"neutral": 0.9, "happy": 0.03, "sad": 0.03, "afraid": 0.02, "angry": 0.02}, "max_emotion": 0.03, "passed": True},
            {"group": "emotional", "sentence": "दो", "scores": {"neutral": 0.1, "happy": 0.02, "sad": 0.02, "afraid": 0.02, "angry": 0.84}, "max_emotion": 0.84, "passed": False},
        ],
    }
    killtest = {
        "model": "secret-preview-id",
        "listeners_completed": 1,
        "listeners_expected": 3,
        "n": 30,
        "labels_expected": 90,
        "correct": 12,
        "accuracy": 0.4,
        "decision": "pending",
        "by_delivery": {"angry": {"n": 6, "correct": 4, "accuracy": 4 / 6}},
    }
    (tmp_path / "cases.json").write_text(json.dumps(catalogue), encoding="utf-8")
    (tmp_path / "prism_calibration.json").write_text(json.dumps(calibration), encoding="utf-8")
    (tmp_path / "killtest_report.json").write_text(json.dumps(killtest), encoding="utf-8")

    payload = build_lab(tmp_path)
    encoded = json.dumps(payload)
    assert "secret-preview-id" not in encoded
    assert "culprit" not in encoded
    assert "tts_model" not in encoded
    assert "c99" not in encoded
    assert payload["pipeline"]["cases"] == 1
    assert payload["pipeline"]["clips"] == 3
    assert payload["pipeline"]["wer_exact"] == 2
    assert payload["pipeline"]["wer_max"] == 0.1
    assert payload["pipeline"]["acoustics"]["angry"]["duration_s"] == 3.0
    assert payload["calibration"]["neutral_passed"] == 1
    assert payload["calibration"]["emotional_rejected"] == 1
    assert payload["killtest"]["correct"] == 12


def test_lab_handles_missing_files_without_fabricating(tmp_path: Path) -> None:
    payload = build_lab(tmp_path)
    assert payload["pipeline"] is None
    assert payload["calibration"] is None
    assert payload["killtest"] is None
    assert payload["chance"]["accuse"] == 0.3333
