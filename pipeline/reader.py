"""Run the transcript-only control through a real Token Factory model."""

import json
from datetime import UTC, datetime
from functools import partial
from time import sleep
from typing import Any
from unicodedata import normalize

import httpx

from pipeline.config import DATA, read_setting, write_atomic
from pipeline.paid import PaidCalls, ServiceError
from pipeline.schema import SUSPECTS

MODEL = "gemma4"
ENDPOINT = "https://api.sarvam.ai/v2/chat/completions"
OUTPUT = DATA / "reader_snapshot.json"
SYSTEM = (
    "This is a three-suspect mystery with one hidden culprit. "
    "You only see the suspects' transcript. Make one forced choice, even if the text supplies no clue. "
    "Respond with exactly one uppercase letter: A, B, or C."
)


def request_for(sentence: str) -> dict[str, Any]:
    words = normalize("NFC", sentence)
    return {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": "\n".join(f"{label}: {words}" for label in SUSPECTS)},
        ],
        "max_tokens": 32,
    }


def choose(client: httpx.Client, parameters: dict[str, Any]) -> dict[str, str]:
    for attempt in range(4):
        response = client.post(ENDPOINT, json=parameters)
        if response.is_success:
            try:
                choice = response.json()["choices"][0]["message"]["content"].strip()
            except (KeyError, IndexError, AttributeError, TypeError, ValueError):
                raise ServiceError("Token Factory returned no usable answer.") from None
            if choice not in SUSPECTS:
                raise ServiceError("Token Factory returned an answer outside A, B or C.")
            return {"choice": choice}
        if attempt == 3 or (response.status_code != 429 and response.status_code < 500):
            raise ServiceError(f"Token Factory returned HTTP {response.status_code}.")
        sleep(2 ** attempt)
    raise AssertionError("Retry loop did not return")


def evaluate(cases: list[dict], calls: PaidCalls, client: httpx.Client) -> dict:
    eligible = [entry["case"] for entry in cases if entry.get("approved") is True and entry["case"]["lang"] == "hi-IN"]
    if not eligible or len({case["id"] for case in eligible}) != len(eligible):
        raise ValueError("Expected unique approved Hindi rounds.")
    hits = 0
    for case in eligible:
        parameters = request_for(case["sentence"])
        answer = calls.cached_request("token-factory-reader", parameters, partial(choose, client, parameters))
        hits += answer["choice"] == case["culprit"]
    return {"model": MODEL, "case_ids": [case["id"] for case in eligible], "hits": hits, "n": len(eligible),
            "run_date": datetime.now(UTC).date().isoformat()}


def main() -> None:
    key = read_setting("SARVAM_API_KEY")
    if not key:
        raise SystemExit("Set SARVAM_API_KEY in the local .env to run the Reader.")
    data = json.loads((DATA / "cases.json").read_bytes())
    try:
        with httpx.Client(headers={"api-subscription-key": key}, timeout=30.0) as client:
            result = evaluate(data["cases"], PaidCalls(), client)
    except (ServiceError, ValueError) as error:
        raise SystemExit(str(error)) from None
    write_atomic(OUTPUT, (json.dumps(result, indent=2) + "\n").encode("utf-8"))
    print(f"Token Factory {MODEL}: {result['hits']}/{result['n']} transcript-only guesses matched.")


if __name__ == "__main__":
    main()
