import argparse
import json
from secrets import randbits

from pydantic import ValidationError

from pipeline.case_services import DRAFT_MODEL, GATE_MODEL, draft_batch, prism_scores
from pipeline.cases import assign_case
from pipeline.config import DATA, write_atomic
from pipeline.gate import NEUTRALITY_LIMIT, emotional_max, gate_errors
from pipeline.paid import PaidCalls, ServiceError
from pipeline.schema import EMOTIONS

SEED_PATH = DATA / "cache" / "case-seed.txt"
TARGET = 8


def write_json(name: str, value: object) -> None:
    content = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
    write_atomic(DATA / name, content.encode("utf-8"))


def seed() -> int:
    if not SEED_PATH.is_file():
        try:
            write_atomic(SEED_PATH, str(randbits(64)).encode("ascii"), overwrite=False)
        except FileExistsError:
            pass
    return int(SEED_PATH.read_bytes())


def prepare(calls: PaidCalls) -> None:
    cases = []
    rejected = []
    seen = set()
    case_seed = seed()
    for batch in range(1, 4):
        for draft in draft_batch(calls, batch):
            if draft.sentence in seen:
                rejected.append({"sentence": draft.sentence, "reasons": ["Duplicate sentence"]})
                continue
            seen.add(draft.sentence)
            scores = prism_scores(calls, draft.sentence)
            case = assign_case(draft, scores, len(cases), case_seed)
            errors = gate_errors(case, [case.sentence] * len(case.suspects))
            if errors:
                rejected.append({"sentence": draft.sentence, "scores": scores, "reasons": errors})
                continue
            cases.append(case.model_dump(mode="json"))
            print(f"Validated Hindi case {len(cases)}/{TARGET}", flush=True)
            if len(cases) == TARGET:
                break
        if len(cases) == TARGET:
            break
    write_json("rejected.json", rejected)
    write_json("case_drafts.json", {"draft_model": DRAFT_MODEL, "gate_model": GATE_MODEL, "cases": cases})
    if len(cases) != TARGET:
        raise ServiceError(f"Only {len(cases)}/{TARGET} passed the text gates.")
    print(f"Ready for Hindi review. Rejected text drafts: {len(rejected)}.")


def calibrate(calls: PaidCalls) -> None:
    examples = json.loads((DATA / "prism_examples.json").read_bytes())
    rows = []
    for group, sentences in examples.items():
        for index, text in enumerate(sentences, 1):
            scores = prism_scores(calls, text)
            maximum = emotional_max(scores)
            passed = maximum <= NEUTRALITY_LIMIT
            rows.append({"group": group, "sentence": text, "scores": scores, "max_emotion": maximum, "passed": passed})
            cells = " ".join(f"{emotion}={scores[emotion]:.3f}" for emotion in EMOTIONS)
            print(f"{group} {index:02} {cells} {'pass' if passed else 'reject'}", flush=True)
    write_json("prism_calibration.json", {"model": GATE_MODEL, "threshold": NEUTRALITY_LIMIT, "rows": rows})


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare or calibrate Hindi case definitions.")
    parser.add_argument("command", choices=("prepare", "calibrate"))
    args = parser.parse_args()
    try:
        operation = prepare if args.command == "prepare" else calibrate
        operation(PaidCalls())
    except (ServiceError, ValidationError, ValueError) as exc:
        parser.exit(1, f"Case preparation stopped: {exc}\n")


if __name__ == "__main__":
    main()
