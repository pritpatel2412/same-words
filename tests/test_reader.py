import httpx

from api.reader import ReaderSnapshot, comparison
from pipeline.paid import PaidCalls
from pipeline.reader import evaluate, request_for


def test_text_only_requests_and_public_aggregate(tmp_path):
    requests = []

    def reply(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(200, json={"choices": [{"message": {"content": "B"}}]})

    cases = [
        {"approved": True, "case": {"id": "c01", "lang": "hi-IN", "sentence": "टोपी बेंच के नीचे रखी थी।",
                                    "culprit": "B", "evidence": "private witness clue", "speaker": "private cast"}},
        {"approved": False, "case": {"id": "c02", "lang": "hi-IN", "sentence": "hidden", "culprit": "A"}},
        {"approved": True, "case": {"id": "c11", "lang": "gu-IN", "sentence": "other language", "culprit": "A"}},
    ]
    with httpx.Client(transport=httpx.MockTransport(reply)) as client:
        calls = PaidCalls(tmp_path)
        result = evaluate(cases, calls, client)
        assert evaluate(cases, calls, client) == result
    assert len(requests) == 1
    assert requests[0].url.path == "/v2/chat/completions"
    prompt = request_for(cases[0]["case"]["sentence"])["messages"][1]["content"]
    assert len({line[3:] for line in prompt.splitlines()}) == 1
    assert b"private" not in requests[0].content and b"c01" not in requests[0].content
    assert result["hits"] == result["n"] == 1
    data = comparison(ReaderSnapshot.model_validate(result), {"c01": (2, 3), "c11": (7, 10)})
    assert data["listeners"]["hits"] == 2 and data["listeners"]["n"] == 3
    assert "case_ids" not in data
