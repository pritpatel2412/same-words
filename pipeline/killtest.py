import argparse
import logging
from itertools import product
from random import SystemRandom
from secrets import token_urlsafe
from uuid import uuid4

from pipeline.config import write_atomic
from pipeline.render import (
    CACHE,
    DELIVERIES,
    Backend,
    FlashBackend,
    Renderer,
    RenderError,
    complete_wav,
    configured_renderer,
)
from pipeline.trial import TRIAL_DIR, Clip, Report, Trial, TrialStore

SENTENCES = (
    "The book is on the table.",
    "I left the envelope by the door.",
    "The window faces the street.",
)
SPEAKERS = ("aparna_en_companion", "shubh_en_narration_gentle")
FLASH_SPEAKERS = ("simran_en_customer", "shubh_enhi_companion")
LANGUAGE = "en-IN"


def build_trial(renderer: Renderer) -> Trial:
    rng = SystemRandom()
    clips = {}
    speakers = FLASH_SPEAKERS if isinstance(renderer.backend, FlashBackend) else SPEAKERS
    combinations = list(product(DELIVERIES, SENTENCES, speakers))
    for index, (delivery, sentence, speaker) in enumerate(combinations, 1):
        audio = renderer.render(sentence, delivery, speaker, LANGUAGE)
        clip_id = uuid4().hex
        clips[clip_id] = Clip(id=clip_id, sentence=sentence, speaker=speaker, delivery=delivery, wav=audio.name)
        print(f"Prepared clip {index}/{len(combinations)}", flush=True)

    listeners = {token_urlsafe(18): rng.sample(list(clips), len(clips)) for _ in range(3)}
    return Trial(
        model=renderer.backend.model,
        language=LANGUAGE,
        deliveries=list(DELIVERIES),
        clips=clips,
        listeners=listeners,
    )


def print_links(store: TrialStore) -> None:
    for index, token in enumerate(store.trial.listeners, 1):
        print(f"Listener {index}: http://127.0.0.1:8000/killtest#{token}")


def print_report(report: Report) -> None:
    print(f"Listeners completed: {report['listeners_completed']}/{report['listeners_expected']}")
    print(f"Labels saved: {report['n']}/{report['labels_expected']}")
    for delivery, result in {"overall": report, **report["by_delivery"]}.items():
        percent = "pending" if result["accuracy"] is None else f"{result['accuracy']:.1%}"
        print(f"{delivery.capitalize()}: {percent} ({result['correct']}/{result['n']})")
    print(f"Decision: {report['decision']}")


def prepare(backend: Backend) -> TrialStore:
    renderer = configured_renderer(backend)
    manifest = TRIAL_DIR / "manifest.json"
    if manifest.is_file():
        store = TrialStore()
        if store.trial.model != renderer.backend.model:
            raise RenderError("A listening trial already exists for a different model.")
        for clip in store.trial.clips.values():
            wav = CACHE / clip.wav
            if not wav.is_file() or not complete_wav(wav.read_bytes()):
                restored = renderer.render(clip.sentence, clip.delivery, clip.speaker, store.trial.language)
                if restored.name != clip.wav:
                    raise RenderError("This trial was created with different rendering settings.")
        return store
    trial = build_trial(renderer)
    try:
        write_atomic(manifest, trial.model_dump_json(indent=2).encode("utf-8"), overwrite=False)
    except FileExistsError:
        return prepare(backend)
    return TrialStore()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the SAME WORDS blind listening test.")
    parser.add_argument("command", choices=("prepare", "links", "report"))
    parser.add_argument("--backend", choices=("expressive", "flash"), default="expressive")
    args = parser.parse_args()
    logging.basicConfig(level=logging.WARNING)
    try:
        store = prepare(args.backend) if args.command == "prepare" else TrialStore()
        if args.command == "links":
            print_links(store)
        else:
            print_report(store.save_report())
    except FileNotFoundError:
        parser.exit(1, "No listening trial found. Run the prepare command first.\n")
    except RenderError as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
