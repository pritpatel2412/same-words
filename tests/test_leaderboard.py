import json
import re

from api.leaderboard import build_leaderboard, handle_for


def _row(session: str, correct: bool, lang: str, matched: int, ts: str) -> tuple:
    intended = {"A": "neutral", "B": "happy", "C": "sad"}
    moods = ["neutral", "happy", "sad"]
    perceived = {
        k: moods[i] if i < matched else "angry"
        for i, k in enumerate("ABC")
    }
    return (session, correct, lang, json.dumps(intended), json.dumps(perceived), ts)


def test_handles_are_deterministic_clean_and_rerollable() -> None:
    h1 = handle_for("abc-123", 0)
    h2 = handle_for("abc-123", 0)
    h3 = handle_for("abc-123", 1)
    assert h1 == h2
    assert h1 != h3
    assert re.fullmatch(r"[A-Z][a-z]+[A-Z][a-z]+-\d{2}", h1)


def test_leaderboard_ranks_by_server_stats_and_never_leaks_session_ids() -> None:
    rows = [
        _row("secret-s1", True, "hi-IN", 3, "2026-12-25T10:00:00"),
        _row("secret-s1", True, "gu-IN", 2, "2026-12-25T10:01:00"),
        _row("secret-s2", True, "hi-IN", 1, "2026-12-25T10:02:00"),
        _row("secret-s3", False, "ta-IN", 0, "2026-12-25T10:03:00"),
    ]
    board = build_leaderboard(rows, {"secret-s1": 2}, sort="score", min_rounds=1, me="secret-s2")
    encoded = json.dumps(board)
    assert "secret-s1" not in encoded
    assert "secret-s2" not in encoded
    assert "secret-s3" not in encoded
    assert board["total_players"] == 3
    assert board["entries"][0]["handle"] == handle_for("secret-s1", 2)
    assert board["entries"][0]["streak"] == 2
    assert board["entries"][0]["languages"] == 2
    assert board["you"]["rank"] == 2
    assert board["your_handle"] == handle_for("secret-s2", 0)

    filtered = build_leaderboard(rows, min_rounds=2)
    assert filtered["ranked_players"] == 1
    assert filtered["total_players"] == 3
