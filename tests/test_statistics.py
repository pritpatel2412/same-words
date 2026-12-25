import json
from math import isclose

from api.statistics import summarise, wilson
from pipeline.cases import SPEAKERS


def test_wilson_known_boundaries_and_no_guesses() -> None:
    assert wilson(0, 0) is None
    lo, hi = wilson(5, 10)
    assert isclose(lo, .2366, abs_tol=.0001)
    assert isclose(hi, .7634, abs_tol=.0001)
    assert wilson(0, 6)[0] == 0
    assert wilson(6, 6)[1] == 1
    blank = summarise([])
    assert blank["players"] == blank["guesses"] == 0
    assert blank["match"]["interval"] is None


def test_perception_rows_are_intended_and_columns_perceived() -> None:
    intended = {"A": "neutral", "B": "happy", "C": "sad"}
    perceived = {"A": "neutral", "B": "sad", "C": "happy"}
    speakers = dict(zip("ABC", SPEAKERS, strict=True))
    rows = [("anonymous-id", True, "ta-IN", json.dumps(speakers), json.dumps(intended), json.dumps(perceived))]
    report = summarise(rows)
    assert report["players"] == report["guesses"] == report["solved"]["hits"] == 1
    assert report["matrix"]["happy"]["counts"]["sad"] == 1
    assert report["matrix"]["happy"]["n"] == 1
    assert report["matrix"]["happy"]["early"]
    assert report["match"]["hits"] == 1 and report["match"]["n"] == 3
    assert "anonymous-id" not in json.dumps(report)
    assert not any(name in json.dumps(report) for name in SPEAKERS)
    assert summarise(rows, language="gu-IN")["guesses"] == 0
    assert summarise(rows, speaker=1)["match"]["n"] == 1
