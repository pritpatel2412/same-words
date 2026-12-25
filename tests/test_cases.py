from collections import Counter

import pytest
from pydantic import ValidationError

from pipeline.cases import assign_case
from pipeline.gate import emotional_max, gate_errors
from pipeline.schema import EMOTIONS, Draft, DraftBatch

DRAFT = Draft(title="लाल फ़ाइल", story="तीन लोगों ने एक ही मेज़ पर रखी फ़ाइल देखी थी।", sentence="फ़ाइल मेज़ पर रखी थी।")
SCORES = {"neutral": 0.6, "happy": 0.1, "sad": 0.1, "afraid": 0.1, "angry": 0.1}


def test_seed_holds_and_speakers_rotate_across_deliveries() -> None:
    cases = [assign_case(DRAFT, SCORES, index, 25) for index in range(15)]
    assert cases == [assign_case(DRAFT, SCORES, index, 25) for index in range(15)]
    assert cases != [assign_case(DRAFT, SCORES, index, 26) for index in range(15)]
    assert set(Counter(case.culprit for case in cases).values()) == {5}
    deliveries = {(suspect.speaker, suspect.delivery) for case in cases for suspect in case.suspects}
    assert len(deliveries) == 3 * len(EMOTIONS)


def test_gates_check_identical_words_and_one_culprit() -> None:
    case = assign_case(DRAFT, SCORES, 0, 25)
    same = [case.sentence] * 3
    assert gate_errors(case, same) == []
    assert gate_errors(case, [case.sentence] * 2) == ["G2: spoken lines differ"]
    wrong = next(suspect.id for suspect in case.suspects if suspect.id != case.culprit)
    assert gate_errors(case.model_copy(update={"culprit": wrong}), same)[0].startswith("G5")


def test_neutral_probability_is_excluded_and_boundary_passes() -> None:
    assert emotional_max(SCORES) == 0.1
    scores = {"neutral": 0.40, "happy": 0.30, "sad": 0.1, "afraid": 0.1, "angry": 0.1}
    case = assign_case(DRAFT, scores, 0, 25)
    assert gate_errors(case, [case.sentence] * 3) == []
    rejected = {**scores, "neutral": 0.39, "happy": 0.31}
    case = assign_case(DRAFT, rejected, 0, 25)
    assert gate_errors(case, [case.sentence] * 3)[0].startswith("G1")


@pytest.mark.parametrize("payload", ["oops", '{"drafts":[]}', '{"drafts":[{"culprit":"A"}]}'])
def test_bad_model_json_is_rejected(payload: str) -> None:
    with pytest.raises(ValidationError):
        DraftBatch.model_validate_json(payload)
