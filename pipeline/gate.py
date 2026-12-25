from collections.abc import Iterable
from math import isclose
from unicodedata import normalize

from pipeline.cases import EVIDENCE
from pipeline.schema import EMOTIONS, SUSPECTS, Delivery, SpokenCase

NEUTRALITY_LIMIT = 0.30


def emotion_probabilities(scores: dict[Delivery, float]) -> dict[Delivery, float]:
    if set(scores) != set(EMOTIONS) or any(not 0 <= value <= 1 for value in scores.values()):
        raise ValueError("Prism must return a probability for all five labels.")
    if not isclose(sum(scores.values()), 1, abs_tol=0.01):
        raise ValueError("Prism probabilities must sum to one.")
    return scores


def emotional_max(scores: dict[Delivery, float]) -> float:
    return max(emotion_probabilities(scores)[emotion] for emotion in EMOTIONS if emotion != "neutral")


def gate_errors(case: SpokenCase, rendered_texts: Iterable[str]) -> list[str]:
    errors = []
    if emotional_max(case.prism) > NEUTRALITY_LIMIT:
        errors.append("G1: text implies an emotion above 0.30")
    texts = [normalize("NFC", text).encode("utf-8") for text in rendered_texts]
    if texts != [normalize("NFC", case.sentence).encode("utf-8")] * len(SUSPECTS):
        errors.append("G2: spoken lines differ")
    matches = [suspect.id for suspect in case.suspects if suspect.delivery == case.target_delivery]
    if (
        matches != [case.culprit]
        or case.evidence != EVIDENCE[case.target_delivery]
        or {suspect.id for suspect in case.suspects} != set(SUSPECTS)
        or len({suspect.speaker for suspect in case.suspects}) != len(SUSPECTS)
    ):
        errors.append("G5: clue does not uniquely identify the culprit")
    return errors
