"""Build language challenges for an existing Hindi mystery without changing its clue."""

import argparse
import json
import unicodedata
from random import Random

from sarvamai import SarvamAI

from pipeline.build import CATALOGUE, read_json, verify_clip
from pipeline.case_services import prism_scores
from pipeline.config import DATA
from pipeline.gate import gate_errors
from pipeline.paid import REQUEST_OPTIONS, PaidCalls, ServiceError
from pipeline.prepare_cases import seed, write_json
from pipeline.render import Renderer, RenderError, configured_renderer
from pipeline.schema import SUSPECTS, Case, Delivery, Suspect, Translation

# Stable order determines the last digit of each language variant's case ID.
LANGUAGES = {
    "gu-IN": ("Gujarati", 0x0A80),
    "ta-IN": ("Tamil", 0x0B80),
    "mr-IN": ("Marathi", 0x0900),
    "bn-IN": ("Bengali", 0x0980),
    "te-IN": ("Telugu", 0x0C00),
    "kn-IN": ("Kannada", 0x0C80),
    "ml-IN": ("Malayalam", 0x0D00),
    "pa-IN": ("Punjabi", 0x0A00),
    "od-IN": ("Odia", 0x0B00),
}


def translate(calls: PaidCalls, text: str, lang: str) -> str:
    parameters = {"input": text, "model": "sarvam-translate:v1",
                  "source_language_code": "hi-IN", "target_language_code": lang}

    def request(client: SarvamAI) -> dict[str, str]:
        result = client.text.translate(**parameters, request_options=REQUEST_OPTIONS)
        return {"text": result.translated_text}

    result = calls.cached("translate", parameters, request)
    return unicodedata.normalize("NFC", result["text"].strip())


def adapt(source: Case, lang: str, line: str, scores: dict[Delivery, float], key: int) -> Translation:
    _, start = LANGUAGES[lang]
    if line == source.sentence or not any(start <= ord(c) < start + 128 and c.isalpha() for c in line):
        raise ValueError("Wrong script or untranslated line")
    offset = list(LANGUAGES).index(lang)
    # Independently balance culprit positions and voice identities in every block of three.
    rng = Random(f"{key}-{source.id}-{offset // 3}")
    culprit = rng.sample(SUSPECTS, 3)[offset % 3]
    speakers = rng.sample([s.speaker for s in source.suspects], 3)
    voices = speakers[offset % 3:] + speakers[:offset % 3]
    others = [s.delivery for s in source.suspects if s.delivery != source.target_delivery]
    rng.shuffle(others)
    positions = [culprit, *(s for s in SUSPECTS if s != culprit)]
    cast = [Suspect(id=s, speaker=speaker, delivery=delivery)
            for s, speaker, delivery in zip(positions, voices, [source.target_delivery, *others], strict=True)]
    return Translation(
        id=f"c{int(source.id[1:])}{offset + 1}", lang=lang, title=source.title, story=source.story,
        source_id=source.id, source_sentence=source.sentence, sentence=line, evidence=source.evidence,
        target_delivery=source.target_delivery, suspects=sorted(cast, key=lambda s: s.id),
        culprit=culprit, prism=scores,
    )


def render_variant(source: Case, lang: str, renderer: Renderer, calls: PaidCalls) -> dict:
    line = translate(calls, source.sentence, lang)
    scores = prism_scores(calls, line, LANGUAGES[lang][0])
    case = adapt(source, lang, line, scores, seed())
    errors = gate_errors(case, [line] * 3)
    if errors:
        raise ValueError(", ".join(errors))
    audio = {}
    for person in case.suspects:
        try:
            audio[person.id] = verify_clip(case, person, renderer, calls)
        except ValueError as exc:
            raise ValueError(f"{person.id} {exc}") from exc
    return {"case": case.model_dump(mode="json"), "audio": audio, "approved": False}


def build_languages(source_id: str, languages: list[str]) -> int:
    payload = json.loads(CATALOGUE.read_bytes())
    source = next((item["case"] for item in payload["cases"] if item["case"]["id"] == source_id), None)
    if source is None or source.get("lang") != "hi-IN":
        raise ValueError("Choose a Hindi case from the verified catalogue.")
    renderer, calls = configured_renderer(), PaidCalls()
    if renderer.backend.model != payload["tts_model"]:
        raise ValueError("Rebuild the base catalogue for the configured renderer first.")
    rejected = read_json(DATA / "rejected.json", [])
    ready = 0
    for lang in languages:
        ref = {"case": source_id, "stage": "language", "language": lang}
        rejected = [e for e in rejected if not all(e.get(k) == v for k, v in ref.items())]
        print(f"{source_id} {lang}: checking translation, neutrality and three voices", flush=True)
        try:
            entry = render_variant(Case.model_validate(source), lang, renderer, calls)
        except (ValueError, RenderError, ServiceError) as exc:
            rejected.append({**ref, "reasons": [str(exc)]})
            print(f"{lang}: held for review ({str(exc).split('Heard:')[0]})", flush=True)
        else:
            items = payload["cases"]
            previous = next((e for e in items if e["case"]["id"] == entry["case"]["id"]), None)
            if previous and previous["case"] == entry["case"] and previous["audio"] == entry["audio"]:
                entry["approved"] = previous["approved"]
            payload["cases"] = [e for e in items if e is not previous] + [entry]
            write_json(CATALOGUE.name, payload)
            ready += 1
            print(f"{lang}: verified {entry['case']['id']}", flush=True)
        write_json("rejected.json", rejected)
    return ready


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", default="c01")
    parser.add_argument("--languages", choices=LANGUAGES, nargs="+", default=list(LANGUAGES))
    args = parser.parse_args()
    try:
        passed = build_languages(args.case, args.languages)
        print(f"{passed}/{len(args.languages)} language challenges verified. Human review required before release.")
        if passed != len(args.languages):
            raise SystemExit(1)
    except (ValueError, FileNotFoundError, RenderError, ServiceError) as error:
        parser.exit(1, f"{error}\n")
