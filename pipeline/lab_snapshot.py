"""Export aggregate evidence for deployments without the private lab artifacts."""

import json
from datetime import UTC, datetime

from api.lab import build_lab
from pipeline.config import DATA
from pipeline.schema import EMOTIONS

PUBLIC_PATH = DATA / "lab_snapshot.json"


def public_snapshot(lab: dict, date: str) -> dict:
    calibration = lab["calibration"]
    killtest = lab["killtest"]
    if calibration is not None:
        calibration = {
            **{key: calibration[key] for key in ("threshold", "neutral_total", "neutral_passed",
                                                "emotional_total", "emotional_rejected")},
            "rows": [
                {"group": row["group"], "passed": row["passed"], "max_emotion": row["max_emotion"],
                 "scores": {mood: row["scores"][mood] for mood in EMOTIONS if mood in row["scores"]}}
                for row in calibration["rows"]
            ],
        }
    if killtest is not None:
        killtest = {
            **{key: killtest[key] for key in ("listeners_completed", "listeners_expected", "n", "labels_expected",
                                             "correct", "accuracy", "decision")},
            "by_delivery": {
                mood: {key: killtest["by_delivery"][mood][key] for key in ("n", "correct", "accuracy")}
                for mood in EMOTIONS if mood in killtest["by_delivery"]
            },
        }
    return {"pipeline": lab["pipeline"], "calibration": calibration, "killtest": killtest, "snapshot_date": date}


def main() -> None:
    lab = build_lab()
    if lab["pipeline"] is None:
        raise SystemExit("No approved local pipeline evidence. The published snapshot was kept.")
    date = datetime.now(UTC).date().isoformat()
    snapshot = public_snapshot(lab, date)
    PUBLIC_PATH.write_text(json.dumps(snapshot, indent=2, allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
