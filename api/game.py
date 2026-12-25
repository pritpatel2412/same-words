import json
import os
import re
import sqlite3
from contextlib import closing
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from api import database as db
from api.scenes import scene_for
from api.traffic import observed_traffic
from pipeline.cases import SPEAKERS
from pipeline.config import DATA
from pipeline.schema import EMOTIONS, SUSPECTS, Delivery, SuspectId

router = APIRouter()
CATALOGUE = DATA / "cases.json"
AUDIO = DATA / "audio"
GUESSES = DATA / "guesses.db"


class Guess(BaseModel):
    model_config = ConfigDict(extra="forbid")

    session: UUID
    case_id: str = Field(pattern=r"^c\d{2}$")
    suspect: SuspectId
    perceived: dict[SuspectId, Delivery]

    @field_validator("perceived")
    @classmethod
    def require_all_suspects(cls, value: dict[SuspectId, Delivery]) -> dict[SuspectId, Delivery]:
        if set(value) != set(SUSPECTS):
            raise ValueError("Tag all three voices before accusing a suspect.")
        return value


def available_cases(catalogue: Path = CATALOGUE) -> list[dict]:
    if catalogue == CATALOGUE and db.connection_url():
        return db.published()
    if not catalogue.is_file():
        return []
    review = os.environ.get("SAME_WORDS_REVIEW") == "1"
    payload = json.loads(catalogue.read_bytes())
    return [entry for entry in payload["cases"] if entry["approved"] or review]


def playable(entry: dict, folder: Path) -> bool:
    audio = entry.get("audio", {})
    remote = folder == AUDIO and bool(db.connection_url())
    return set(audio) == set(SUSPECTS) and all(
        re.fullmatch(r"[a-f\d]{32}\.wav", clip.get("file", "")) and (remote or (folder / clip["file"]).is_file())
        for clip in audio.values()
    )


def find_case(case_id: str) -> dict:
    for entry in available_cases():
        if entry["case"]["id"] == case_id and playable(entry, AUDIO):
            return entry
    raise HTTPException(404, "Case not available.")


def public_case(entry: dict) -> dict:
    case = entry["case"]
    scene = scene_for(case)
    # Keep visual identities stable when the speaker rotation changes.
    speakers = sorted({person["speaker"] for person in case["suspects"]})
    cast = SPEAKERS if set(speakers) == set(SPEAKERS) else speakers
    portraits = {person["id"]: cast.index(person["speaker"]) for person in case["suspects"]}
    return {
        "id": case["id"],
        "lang": case["lang"],
        "title": scene.title,
        "story": scene.story,
        "scene": scene.tile,
        "sentence": case["sentence"],
        "evidence": case["evidence"],
        "options": list(EMOTIONS),
        "suspects": [
            {"id": suspect, "portrait": portraits[suspect],
             "audio_url": f"/api/voice/{entry['audio'][suspect]['file']}"}
            for suspect in SUSPECTS
        ],
    }


def record_guess(database: Path, guess: Guess, entry: dict) -> dict:
    values = db.guess_values(guess, entry)
    database.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database, timeout=10)) as connection, connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS game_guesses (
                session TEXT NOT NULL, case_id TEXT NOT NULL, accused TEXT NOT NULL,
                perceived TEXT NOT NULL, correct INTEGER NOT NULL, culprit TEXT NOT NULL,
                intended TEXT NOT NULL, speakers TEXT NOT NULL, language TEXT NOT NULL,
                recorded_at TEXT DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (session, case_id)
            )
        """)
        connection.execute("""
            INSERT INTO game_guesses (session, case_id, accused, perceived, correct, culprit, intended, speakers, language)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (session, case_id) DO NOTHING
        """, values)
        saved = connection.execute(
            "SELECT accused, perceived, correct, culprit, intended FROM game_guesses WHERE session = ? AND case_id = ?",
            values[:2],
        ).fetchone()
    return verdict(saved)


def verdict(saved: tuple) -> dict:
    accused, saved_labels, correct, culprit, saved_intended = saved
    intended = json.loads(saved_intended)
    perceived = json.loads(saved_labels)
    return {
        "culprit": culprit,
        "accused": accused,
        "correct": bool(correct),
        "intended": intended,
        "perceived": perceived,
        "matched": sum(perceived[key] == intended[key] for key in SUSPECTS),
    }


@router.get("/api/cases")
def list_cases(response: Response) -> list[dict]:
    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600"
    response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=300, stale-while-revalidate=3600"
    result = []
    for entry in available_cases():
        if not playable(entry, AUDIO):
            continue
        case = entry["case"]
        scene = scene_for(case)
        result.append({"id": case["id"], "title": scene.title, "scene": scene.tile,
                       "lang": case["lang"], "base": case.get("source_id", case["id"])})
    return result


@router.get("/api/cases/{case_id}")
def case_detail(case_id: str, response: Response) -> dict:
    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600"
    response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=300, stale-while-revalidate=3600"
    return public_case(find_case(case_id))


@router.get("/api/voice/{name}")
def game_audio(name: str) -> Response:
    if not re.fullmatch(r"[a-f\d]{32}\.wav", name):
        raise HTTPException(404, "Voice clip not available.")
    if any(audio["file"] == name for entry in available_cases() for audio in entry["audio"].values()):
        headers = {
            "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
            "Vercel-CDN-Cache-Control": "public, s-maxage=604800, immutable",
        }
        if db.connection_url():
            return Response(db.audio_bytes(name), media_type="audio/wav", headers=headers)
        path = AUDIO / name
        if path.is_file():
            return FileResponse(path, media_type="audio/wav", filename="voice.wav", headers=headers)
    raise HTTPException(404, "Voice clip not available.")


def reveal_evidence(entry: dict) -> dict:
    case = entry["case"]
    extras: dict = {}
    prism = case.get("prism")
    if isinstance(prism, dict) and prism:
        extras["prism"] = {k: round(float(prism[k]), 4) for k in EMOTIONS if k in prism}
    acoustics = {
        suspect: clip["features"]
        for suspect, clip in (entry.get("audio") or {}).items()
        if suspect in SUSPECTS and isinstance(clip.get("features"), dict) and clip["features"]
    }
    if len(acoustics) == len(SUSPECTS):
        extras["acoustics"] = acoustics
    return extras


@router.post("/api/guess")
def guess(payload: Guess, request: Request) -> dict:
    entry = find_case(payload.case_id)
    if db.connection_url():
        traffic = observed_traffic(request.headers, vercel=os.getenv("VERCEL") == "1")
        with db.connect() as connection:
            result = verdict(db.store_first(connection, db.guess_values(payload, entry), traffic))
    else:
        state = Path(os.environ.get("SAME_WORDS_STATE_DIR", DATA))
        database = state / ("review.db" if os.environ.get("SAME_WORDS_REVIEW") == "1" else GUESSES.name)
        result = record_guess(database, payload, entry)
    db.bump_read_epoch()
    return {**result, **reveal_evidence(entry)}
