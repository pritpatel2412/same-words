"""Safe, aggregated lab evidence from approved local artifacts. No model IDs or culprits leak."""

import json
import statistics
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import FileResponse

from api.language_wars import language_wars_data, language_wars_page
from api.reader import reader_data
from pipeline.config import DATA, ROOT
from pipeline.schema import EMOTIONS

router = APIRouter()
METRICS = ("duration_s", "pause_ratio", "rms_db", "pitch_median_hz", "pitch_range_semitones")


def _load_json(path: Path) -> dict | None:
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def _median(values: list[float]) -> float | None:
    return round(statistics.median(values), 2) if values else None


def summarise_pipeline(catalogue: dict | None) -> dict | None:
    if not catalogue:
        return None
    approved = [entry for entry in catalogue.get("cases", []) if entry.get("approved") is True]
    if not approved:
        return None
    wers: list[float] = []
    non_neutral: list[float] = []
    languages: set[str] = set()
    by_delivery: dict[str, dict[str, list[float]]] = {
        mood: {metric: [] for metric in METRICS} for mood in EMOTIONS
    }
    for entry in approved:
        case = entry.get("case", {})
        if lang := case.get("lang"):
            languages.add(lang)
        prism = case.get("prism") or {}
        if emotions := [float(prism[m]) for m in EMOTIONS if m != "neutral" and m in prism]:
            non_neutral.append(max(emotions))
        suspects = {s["id"]: s.get("delivery") for s in case.get("suspects", [])}
        for suspect_id, clip in (entry.get("audio") or {}).items():
            if isinstance(clip.get("wer"), (int, float)):
                wers.append(float(clip["wer"]))
            delivery = suspects.get(suspect_id)
            features = clip.get("features") or {}
            if delivery in by_delivery:
                for metric in METRICS:
                    value = features.get(metric)
                    if isinstance(value, (int, float)):
                        by_delivery[delivery][metric].append(float(value))
    acoustics = {
        mood: {
            "n": len(bucket["duration_s"]),
            **{metric: _median(bucket[metric]) for metric in METRICS},
        }
        for mood, bucket in by_delivery.items()
    }
    return {
        "cases": len(approved),
        "clips": sum(len(entry.get("audio") or {}) for entry in approved),
        "languages": sorted(languages),
        "wer_checked": len(wers),
        "wer_exact": sum(1 for value in wers if value == 0.0),
        "wer_max": round(max(wers), 3) if wers else None,
        "prism_checked": len(non_neutral),
        "prism_max_emotion": round(max(non_neutral), 4) if non_neutral else None,
        "acoustics": acoustics,
    }


def summarise_calibration(payload: dict | None) -> dict | None:
    if not payload or not isinstance(payload.get("rows"), list):
        return None
    rows = []
    for item in payload["rows"]:
        scores = item.get("scores") or {}
        rows.append({
            "group": item.get("group"),
            "sentence": item.get("sentence"),
            "max_emotion": round(float(item.get("max_emotion", 0.0)), 4),
            "neutral": round(float(scores.get("neutral", 0.0)), 4),
            "passed": bool(item.get("passed")),
            "scores": {m: round(float(scores[m]), 4) for m in EMOTIONS if m in scores},
        })
    neutral = [r for r in rows if r["group"] == "neutral"]
    emotional = [r for r in rows if r["group"] == "emotional"]
    return {
        "threshold": float(payload.get("threshold", 0.3)),
        "neutral_total": len(neutral),
        "neutral_passed": sum(1 for r in neutral if r["passed"]),
        "emotional_total": len(emotional),
        "emotional_rejected": sum(1 for r in emotional if not r["passed"]),
        "rows": rows,
    }


def summarise_killtest(payload: dict | None) -> dict | None:
    if not payload:
        return None
    return {
        "listeners_completed": int(payload.get("listeners_completed", 0)),
        "listeners_expected": int(payload.get("listeners_expected", 3)),
        "n": int(payload.get("n", 0)),
        "labels_expected": int(payload.get("labels_expected", 90)),
        "correct": int(payload.get("correct", 0)),
        "accuracy": payload.get("accuracy"),
        "decision": payload.get("decision", "pending"),
        "by_delivery": payload.get("by_delivery", {}),
    }


_LAB_CACHE: tuple[tuple[int, ...], dict] | None = None


def _stamp(data_dir: Path) -> tuple[int, ...]:
    return tuple(
        (data_dir / name).stat().st_mtime_ns if (data_dir / name).is_file() else -1
        for name in ("cases.json", "prism_calibration.json", "killtest_report.json")
    )


def build_lab(data_dir: Path = DATA) -> dict:
    global _LAB_CACHE
    stamp = _stamp(data_dir)
    if data_dir == DATA and _LAB_CACHE and _LAB_CACHE[0] == stamp:
        return _LAB_CACHE[1]
    result = {
        "pipeline": summarise_pipeline(_load_json(data_dir / "cases.json")),
        "calibration": summarise_calibration(_load_json(data_dir / "prism_calibration.json")),
        "killtest": summarise_killtest(_load_json(data_dir / "killtest_report.json")),
        "chance": {"accuse": round(1 / 3, 4), "emotion": 0.2},
    }
    if data_dir == DATA:
        _LAB_CACHE = (stamp, result)
    return result


@router.get("/api/lab")
def lab_data() -> dict:
    return lab_with_snapshot()


def lab_with_snapshot() -> dict:
    result = build_lab()
    if all(result[key] is not None for key in ("pipeline", "calibration", "killtest")):
        return result
    snapshot = _load_json(DATA / "lab_snapshot.json")
    if not snapshot:
        return result
    return {
        **result,
        **{key: snapshot.get(key) for key in ("pipeline", "calibration", "killtest") if result[key] is None},
        "snapshot_date": snapshot.get("snapshot_date"),
    }


@router.get("/lab", include_in_schema=False)
def lab_page() -> FileResponse:
    return FileResponse(ROOT / "web" / "lab.html", headers={
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=600",
    })


router.add_api_route("/api/language-wars", language_wars_data)
router.add_api_route("/api/reader", reader_data)
router.add_api_route("/language-wars", language_wars_page, include_in_schema=False)
