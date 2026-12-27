from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from api import dictate, doc_ai


def test_validate_note_bytes_checks_magic_and_size() -> None:
    doc_ai.validate_note_bytes(b"\x89PNG\r\n\x1a\nfake", "image/png")
    doc_ai.validate_note_bytes(b"\xff\xd8\xff\xe0fake", "image/jpeg")
    doc_ai.validate_note_bytes(b"%PDF-1.7", "application/pdf")
    with pytest.raises(HTTPException) as exc:
        doc_ai.validate_note_bytes(b"not-a-png", "image/png")
    assert exc.value.status_code == 400
    with pytest.raises(HTTPException) as exc:
        doc_ai.validate_note_bytes(b"\x89PNG\r\n\x1a\n" + b"0" * (doc_ai._MAX_BYTES + 1), "image/png")
    assert exc.value.status_code == 413


def test_blocks_to_text_respects_reading_order() -> None:
    res = SimpleNamespace(
        documents=[SimpleNamespace(pages=[SimpleNamespace(blocks=[
            SimpleNamespace(reading_order=2, text="रखी है।"),
            SimpleNamespace(reading_order=1, text="चश्मा मेज़ पर"),
        ])])]
    )
    assert doc_ai._blocks_to_text(res) == "चश्मा मेज़ पर रखी है।"


def test_process_note_gates_neutrality_and_signs_token(monkeypatch) -> None:
    monkeypatch.setenv("SARVAM_API_KEY", "test-only-key")
    line = "चश्मा मेज़ पर रखी है।"
    monkeypatch.setattr(doc_ai, "parse_note", lambda calls, raw, mime, name: {"job_id": "j1", "text": line})
    monkeypatch.setattr(doc_ai, "prism_scores", lambda calls, text, lang: {"neutral": 0.95, "happy": 0.02, "sad": 0.01, "afraid": 0.01, "angry": 0.01})
    passed = doc_ai.process_note(b"\x89PNG\r\n\x1a\nfake", "image/png", "note.png")
    assert passed["neutral_passed"] is True
    assert passed["token"] and dictate.verify_dictated_sentence(line, passed["token"]) is True

    monkeypatch.setattr(doc_ai, "prism_scores", lambda calls, text, lang: {"neutral": 0.05, "happy": 0.02, "sad": 0.01, "afraid": 0.01, "angry": 0.91})
    rejected = doc_ai.process_note(b"\x89PNG\r\n\x1a\nfake", "image/png", "note.png")
    assert rejected["neutral_passed"] is False and rejected["token"] is None
