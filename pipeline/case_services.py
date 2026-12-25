from typing import Any

from sarvamai import SarvamAI

from pipeline.gate import emotion_probabilities
from pipeline.paid import REQUEST_OPTIONS, PaidCalls, ServiceError
from pipeline.schema import Delivery, Draft, DraftBatch

DRAFT_MODEL = "sarvam-105b"
GATE_MODEL = "sarvam-prism"
CRITERIA = {
    "neutral": "A neutral factual observation or routine action with no clear emotional tone.",
    "happy": "Wording alone conveys happiness, excitement, joy, or delight.",
    "sad": "Wording alone conveys sorrow, disappointment, or grief.",
    "afraid": "Wording alone conveys fear, panic, or anxiety.",
    "angry": "Wording alone conveys anger, outrage, or hostility.",
}
PROMPT = """Write 12 family-friendly Hindi deduction setups in fluent Devanagari Hindi.
In every setup, one of three people moved an object from its place in a different public
setting. Introduce the incident in one or two natural sentences. A witness heard the person
who moved it, so do not suggest an accidental loss or identify a suspect. For each, write
a matching factual observation of 5–9 plain Hindi words that all three can read verbatim.
For example, "चाबी खिड़की के पास रखी थी।" Use no emotion, accusation, proper names, digits,
sound directions, or English. Copyedit Hindi postpositions, gender, and agreement before
returning {"drafts":[{"title":"…","story":"…","sentence":"…"}]}. No extra keys."""


def draft_batch(calls: PaidCalls, batch: int) -> list[Draft]:
    parameters = {
        "model": DRAFT_MODEL,
        "messages": [{"role": "user", "content": f"{PROMPT}\nDraft batch {batch}."}],
        "reasoning_effort": None,
        "max_tokens": 2400,
        "response_format": {"type": "json_object"},
    }

    def request(client: SarvamAI) -> dict[str, Any]:
        response = client.chat.completions(**parameters, request_options=REQUEST_OPTIONS)
        content = response.choices[0].message.content if response.choices else None
        if not content:
            raise ServiceError("105B did not return case drafts.")
        return DraftBatch.model_validate_json(content).model_dump()

    return DraftBatch.model_validate(calls.cached("drafts", parameters, request)).drafts


def prism_scores(calls: PaidCalls, text: str, language: str = "Hindi") -> dict[Delivery, float]:
    parameters = {
        "model": GATE_MODEL,
        "state": text,
        "questions": {
            "emotion": {
                "type": "choice",
                "instructions": f"Which emotion is conveyed by these {language} words alone? Ignore any imagined speaker or delivery.",
                "criteria": CRITERIA,
            }
        },
    }

    def request(client: SarvamAI) -> dict[str, Any]:
        response = client.decisions.create(**parameters, request_options=REQUEST_OPTIONS)
        answer = response.answers.get("emotion")
        if answer is None or answer.type != "choice":
            raise ServiceError("Prism did not return the requested choice probabilities.")
        return emotion_probabilities(answer.probabilities)

    return emotion_probabilities(calls.cached("prism", parameters, request))
