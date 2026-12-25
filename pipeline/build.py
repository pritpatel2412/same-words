import argparse
import json
from hashlib import sha256
from pathlib import Path

from pipeline.acoustics import describe
from pipeline.config import DATA, write_atomic
from pipeline.paid import PaidCalls, ServiceError
from pipeline.prepare_cases import write_json
from pipeline.render import Renderer, RenderError, configured_renderer
from pipeline.schema import Case, SpokenCase, Suspect
from pipeline.verify import (
    STT_MODEL,
    WER_LIMIT,
    read_audio,
    transcribe,
    word_error_rate,
)

AUDIO = DATA / "audio"
CATALOGUE = DATA / "cases.json"


def verify_clip(case: SpokenCase, suspect: Suspect, renderer: Renderer, calls: PaidCalls) -> dict:
    path = renderer.render(case.sentence, suspect.delivery, suspect.speaker, case.lang)
    samples, rate = read_audio(path)
    transcript = transcribe(calls, path, case.lang)
    wer = word_error_rate(case.sentence, transcript)
    if wer > WER_LIMIT:
        raise ValueError(f"G3: WER {wer:.3f} > {WER_LIMIT:.2f}. Heard: {transcript}")
    content = path.read_bytes()
    digest = sha256(content).hexdigest()
    filename = f"{digest[:32]}.wav"
    features_path = DATA / "cache" / "features" / f"{digest}.json"
    if features_path.is_file():
        features = json.loads(features_path.read_bytes())
    else:
        features = describe(samples, rate)
        write_atomic(features_path, json.dumps(features).encode("utf-8"))
    target = AUDIO / filename
    if not target.is_file() or target.read_bytes() != content:
        write_atomic(target, content)
    return {"file": filename, "wer": wer, "transcript": transcript, "features": features}


def read_json(path: Path, default: object) -> object:
    return json.loads(path.read_bytes()) if path.is_file() else default


def build() -> tuple[int, int]:
    drafts = json.loads((DATA / "case_drafts.json").read_bytes())
    previous = read_json(CATALOGUE, {"cases": []})
    old_cases = {entry["case"]["id"]: entry for entry in previous["cases"]}
    previous_rejects = read_json(DATA / "rejected.json", [])
    rejected = [entry for entry in previous_rejects if entry.get("stage") != "audio"]
    renderer, calls = configured_renderer(), PaidCalls()
    cases = []
    for item in drafts["cases"]:
        case = Case.model_validate(item)
        audio = {}
        for suspect in case.suspects:
            try:
                audio[suspect.id] = verify_clip(case, suspect, renderer, calls)
            except ValueError as exc:
                rejected.append({"stage": "audio", "case": case.id, "suspect": suspect.id, "reasons": [str(exc)]})
        if len(audio) != len(case.suspects):
            print(f"{case.id}: held for audio review", flush=True)
            continue
        old = old_cases.get(case.id, {})
        unchanged = old.get("case") == item and old.get("audio") == audio
        cases.append({"case": item, "audio": audio, "approved": bool(unchanged and old.get("approved"))})
        print(f"{case.id}: three clips passed", flush=True)
    write_json("rejected.json", rejected)
    sources = {entry["case"]["id"]: entry["case"] for entry in cases}
    variants = [entry for entry in previous["cases"] if entry["case"].get("source_id") in sources
                and sources[entry["case"]["source_id"]] == old_cases[entry["case"]["source_id"]]["case"]
                and previous.get("tts_model") == renderer.backend.model]
    write_json("cases.json", {"tts_model": renderer.backend.model, "stt_model": STT_MODEL, "cases": cases + variants})
    return len(cases), len(drafts["cases"])


def main() -> None:
    parser = argparse.ArgumentParser(description="Render and verify the Hindi pilot audio catalogue.")
    parser.parse_args()
    try:
        ready, total = build()
        print(f"{ready}/{total} cases passed automated audio checks. Human approval is pending.")
        if not ready:
            parser.exit(1, "No cases passed the automated audio checks.\n")
    except (FileNotFoundError, RenderError, ServiceError) as exc:
        parser.exit(1, f"Build stopped: {exc}\n")


if __name__ == "__main__":
    main()
