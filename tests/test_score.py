from uuid import uuid4

import pytest
from pydantic import ValidationError

from api.score import ScoreRequest, scorecard


def test_score_is_scoped_to_completed_challenge_rounds_and_omits_answers() -> None:
    labels = '{"A":"happy","B":"angry","C":"sad"}'
    other = '{"A":"afraid","B":"angry","C":"sad"}'
    rows = [("c01", True, labels, other, "hi-IN"), ("c02", False, labels, labels, "hi-IN"),
            ("c11", False, labels, other, "gu-IN")]
    assert scorecard(rows, ["c11", "c01", "c01", "c12"]) == {
        "rounds": ["c11", "c01"], "played": 2, "solved": 1, "matches": 4, "voices": 6, "languages": 2,
    }
    assert scorecard([], ["c01"])["played"] == 0


def test_client_cannot_supply_score_or_unbounded_rounds() -> None:
    with pytest.raises(ValidationError):
        ScoreRequest(session=uuid4(), rounds=["c01"], solved=1)
    with pytest.raises(ValidationError):
        ScoreRequest(session=uuid4(), rounds=["c00"] * 100)
