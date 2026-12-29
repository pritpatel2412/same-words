"""The public report follows exactly the same case set as the text-only control."""
import json
import sqlite3
from contextlib import closing

from fastapi.testclient import TestClient

from api import database, statistics
from api.main import app
from pipeline.cases import SPEAKERS


def test_reader_scope_excludes_other_hindi_rounds_and_restores_filters(tmp_path, monkeypatch):
    monkeypatch.setenv("SAME_WORDS_STATE_DIR", str(tmp_path))
    monkeypatch.setattr(database, "connection_url", lambda: None)
    monkeypatch.setattr(statistics, "DATA", tmp_path)
    snapshot = tmp_path / "reader_snapshot.json"
    snapshot.write_text(json.dumps({
        "model": "gemma4", "case_ids": ["c01", "c02"], "hits": 1, "n": 2, "run_date": "2026-12-25",
    }))
    cast = json.dumps(dict(zip("ABC", SPEAKERS, strict=True)))
    tags = json.dumps({"A": "happy", "B": "sad", "C": "angry"})
    with closing(sqlite3.connect(tmp_path / "guesses.db")) as db, db:
        db.execute("CREATE TABLE game_guesses (session, correct, language, speakers, intended, perceived, case_id)")
        db.executemany("INSERT INTO game_guesses VALUES (?,?,?,?,?,?,?)", [
            ("private-session", ok, lang, cast, tags, tags, key)
            for key, ok, lang in [("c01", 1, "hi-IN"), ("c02", 0, "hi-IN"),
                                  ("c03", 1, "hi-IN"), ("c11", 1, "gu-IN")]
        ])
    with TestClient(app) as client:
        path = "/api/report?cohort=reader"
        response = client.get(path)
        assert "no-store" in response.headers["cache-control"]
        report = response.json()
        assert report["languages"] == ["gu-IN", "hi-IN"]
        assert report["guesses"] == report["reader_rounds"] == 2
        assert report["covered_rounds"] == 2
        assert report["solved"]["hits"] == 1 and report["match"]["n"] == 6
        assert report["traffic"]["unknown"] == 1
        assert "private-session" not in json.dumps(report) and "c01" not in json.dumps(report)
        voice = client.get(path + "&speaker=0").json()
        assert voice["solved"] == report["solved"] and voice["match"]["n"] == 2
        assert client.get("/api/report?language=hi-IN").json()["guesses"] == 3
        assert client.get("/api/report").json()["guesses"] == 4
        assert "covered_rounds" not in client.get("/api/report").json()
        assert client.get("/api/report?cohort=other").status_code == 422
        assert client.get(path + "&language=gu-IN").status_code == 422
        # A saved run can include rounds never played and multiple sessions on one round.
        with closing(sqlite3.connect(tmp_path / "guesses.db")) as db, db:
            db.execute("UPDATE game_guesses SET case_id='c01', session='second' WHERE case_id='c02'")
        database.bump_read_epoch()
        sparse = client.get(path + "&speaker=0").json()
        assert sparse["guesses"] == sparse["players"] == sparse["reader_rounds"] == 2
        assert sparse["covered_rounds"] == 1
        monkeypatch.setattr(statistics, "read_results", list)
        assert client.get(path).json()["covered_rounds"] == 0
        snapshot.write_text("{}")
        assert client.get(path).status_code == 404
