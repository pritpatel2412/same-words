"""Creator-only results for a single blind duel, using isolated SQLite and test tones."""
import base64
import io
import sqlite3
import wave
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.encoders import jsonable_encoder
from fastapi.testclient import TestClient

from api import duel
from api.main import app
from api.statistics import metric


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setenv("SAME_WORDS_REVIEW", "1")
    monkeypatch.setattr(duel, "_rate_hits", {})
    monkeypatch.setattr(duel, "_synthesize_duel_pair", lambda raw, sentence, emotion: (raw, sentence))
    with TestClient(app) as browser:
        yield browser


def create(client: TestClient) -> tuple[str, dict[str, str]]:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, 16000, 0, "NONE", ""))
        wav.writeframes((b"\x00\x10" * 40 + b"\x00\xf0" * 40) * 300)
    response = client.post("/api/duel/create", json={
        "sentence": duel.ALLOWED_SENTENCES[0], "emotion": "angry",
        "consent": True, "audio_b64": base64.b64encode(buf.getvalue()).decode(),
    })
    assert response.status_code == 200
    body = response.json()
    return f"/api/duel/{body['duel_id']}", {"X-Delete-Token": body["delete_token"]}


def test_creator_results_are_private_and_blind_link_stays_blind(client: TestClient) -> None:
    path, owner = create(client)
    _, another_owner = create(client)
    public = client.get(path)
    assert public.status_code == 200
    assert set(public.json()) == {"duel_id", "sentence", "clip_a_url", "clip_b_url", "expires_at", "stats"}
    assert "angry" not in public.text and owner["X-Delete-Token"] not in public.text

    for headers in ({}, {"X-Delete-Token": "wrong"}, another_owner):
        assert client.get(path + "/results", headers=headers).status_code == 403
    empty = client.get(path + "/results", headers=owner)
    assert empty.status_code == 200
    assert "no-store" in empty.headers["cache-control"]
    assert empty.json() == {
        "total_votes": 0, "human": metric(0, 0), "bulbul": metric(0, 0), "spotted_human": metric(0, 0),
    }


def test_first_votes_count_each_performance_independently_per_duel(client: TestClient) -> None:
    path, owner = create(client)
    other, _ = create(client)
    first = {"session": str(uuid4()), "tags": {"A": "angry", "B": "angry"}, "human_pick": "A"}
    both = client.post(path + "/vote", json=first)
    assert both.status_code == 200
    human = both.json()["human_side"]
    ai = both.json()["ai_side"]
    neither = {"session": str(uuid4()), "tags": {"A": "happy", "B": "sad"}, "human_pick": "B"}
    # Changing one's mind cannot replace the stored first vote or add a vote.
    retry = client.post(path + "/vote", json={**neither, "session": first["session"]})
    assert retry.status_code == 200 and retry.json()["tags"] == first["tags"]
    assert client.post(path + "/vote", json=neither).status_code == 200
    assert client.post(other + "/vote", json=first).status_code == 200

    result = client.get(path + "/results", headers=owner)
    assert result.status_code == 200
    assert "no-store" in result.headers["cache-control"]
    assert result.json() == jsonable_encoder({
        "total_votes": 2, "human": metric(1, 2), "bulbul": metric(1, 2), "spotted_human": metric(1, 2),
    })
    asymmetric = {"session": str(uuid4()), "tags": {human: "angry", ai: "afraid"}, "human_pick": ai}
    assert client.post(path + "/vote", json=asymmetric).status_code == 200
    assert client.get(path + "/results", headers=owner).json() == jsonable_encoder({
        "total_votes": 3, "human": metric(2, 3), "bulbul": metric(1, 3), "spotted_human": metric(1, 3),
    })


@pytest.mark.parametrize("expired", [False, True], ids=["deleted", "expired"])
def test_removed_results_are_unavailable_even_to_owner(client: TestClient, tmp_path: Path, expired: bool) -> None:
    path, owner = create(client)
    assert client.get(path + "/results", headers=owner).status_code == 200
    if expired:
        with closing(sqlite3.connect(tmp_path / "duels.db")) as conn, conn:
            conn.execute("UPDATE duels SET expires_at = 0 WHERE id = ?", (path.rsplit("/", 1)[1],))
    else:
        assert client.delete(path, headers=owner).status_code == 200
    assert client.get(path + "/results", headers=owner).status_code == 404
