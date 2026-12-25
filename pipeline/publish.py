"""Publish a complete, approved audio set atomically. No API keys or model IDs leave the build."""
import argparse
import json
import re
from hashlib import sha256
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

from api.database import direct_url
from pipeline.config import DATA, read_setting
from pipeline.gate import gate_errors
from pipeline.schema import SUSPECTS, Case, Translation
from pipeline.traffic_migration import TRAFFIC_DDL

DDL = (
    "CREATE SCHEMA IF NOT EXISTS same_words",
    """CREATE TABLE IF NOT EXISTS same_words.audio (
        name text PRIMARY KEY, wav bytea NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS same_words.catalogue (
        active boolean PRIMARY KEY CHECK(active), contents jsonb NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS same_words.guesses (
        session text NOT NULL, case_id text NOT NULL, accused text NOT NULL, perceived text NOT NULL,
        correct boolean NOT NULL, culprit text NOT NULL, intended text NOT NULL, speakers text NOT NULL,
        language text NOT NULL, recorded_at timestamptz DEFAULT now(), PRIMARY KEY(session, case_id)
    )""",
    """CREATE TABLE IF NOT EXISTS same_words.player_handles (
        session text PRIMARY KEY, salt integer NOT NULL DEFAULT 0
    )""",
    TRAFFIC_DDL,
)


def release_files(catalogue: Path, audio: Path) -> tuple[list[dict], dict[str, bytes]]:
    cases, clips = [], {}
    payload = json.loads(catalogue.read_bytes())
    for item in payload["cases"]:
        if item.get("approved") is not True:
            continue
        model = Translation if "source_id" in item["case"] else Case
        case = model.model_validate(item["case"])
        if gate_errors(case, [case.sentence] * 3) or set(item["audio"]) != set(SUSPECTS):
            raise ValueError("Failed case gate or incomplete audio.")
        names = {}
        for suspect, clip in item["audio"].items():
            name = clip["file"]
            if not re.fullmatch(r"[a-f0-9]{32}\.wav", name) or not 0 <= clip["wer"] <= .25:
                raise ValueError("Invalid clip or failed word check.")
            wav = (audio / name).read_bytes()
            if name != sha256(wav).hexdigest()[:32] + ".wav":
                raise ValueError("Approved clip changed. Repeat verification.")
            names[suspect] = {"file": name}
            clips[name] = wav
        cases.append({"approved": True, "case": case.model_dump(mode="json", exclude={"prism"}), "audio": names})
    if not cases or len(cases) != len({item["case"]["id"] for item in cases}):
        raise ValueError("No approved cases or duplicate case IDs.")
    return cases, clips


def publish(conn: psycopg.Connection, cases: list[dict], clips: dict[str, bytes]) -> None:
    for statement in DDL:
        conn.execute(statement)
    with conn.cursor() as cursor:
        cursor.executemany("INSERT INTO same_words.audio (name, wav) VALUES (%s, %s) "
                           "ON CONFLICT (name) DO NOTHING", list(clips.items()))
    conn.execute("""
        INSERT INTO same_words.catalogue(active, contents) VALUES (true, %s)
        ON CONFLICT (active) DO UPDATE SET contents = excluded.contents
    """, (Jsonb(cases),))
    actual = conn.execute("SELECT name, wav FROM same_words.audio WHERE name=ANY(%s)", (list(clips),)).fetchall()
    if {name: bytes(content) for name, content in actual} != clips:
        raise ValueError("Upload verification failed. Rolling back.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Commit after verification. Otherwise roll back.")
    args = parser.parse_args()
    url = read_setting("DATABASE_URL")
    if not url:
        parser.exit(1, "Set DATABASE_URL in the local .env first.\n")
    cases, clips = release_files(DATA / "cases.json", DATA / "audio")
    try:
        with psycopg.connect(direct_url(url), connect_timeout=12) as conn:
            publish(conn, cases, clips)
            if not args.apply:
                conn.rollback()
    except psycopg.Error as exc:
        parser.exit(1, f"Database publish failed ({exc.sqlstate or type(exc).__name__}).\n")
    print(f"{'Published' if args.apply else 'Rolled back test'}: {len(cases)} cases, {len(clips)} matching clips.")


if __name__ == "__main__":
    main()
