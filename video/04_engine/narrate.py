"""Build the eleven English voiceover takes for the 104-second engine film.

Run from the repository root with python -I -S -B video/04_engine/narrate.py.
Pass --generate once to allow paid Sarvam synthesis for missing source files.
https://docs.sarvam.ai/api-reference/text-to-speech/convert
https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api
"""

import argparse
import hashlib
import importlib.util
import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Day 2's timing helper imports the reviewed Day 1 HTTP client by module
# name. Use a unique name here so that it resolves to the original client.
spec = importlib.util.spec_from_file_location(
    "demo_voice", HERE.parent / "02_demo" / "voiceover.py"
)
demo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(demo)
speech = demo.speech
OUT = speech.DATA / "killtest" / "day4" / "voice"

SCRIPT_HASH = "ae977d143008379bb3c6bd70080f4c212b728e5d8026436c1f35c9629b868168"
WINDOWS = (
    (5.12, 10.72),
    (17.36, 24.90),
    (25.12, 30.92),
    (31.08, 41.94),
    (42.15, 50.92),
    (51.12, 57.78),
    (61.40, 70.96),
    (71.12, 80.90),
    (81.10, 89.92),
    (90.09, 96.94),
    (97.22, 103.76),
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true", help="Allow paid synthesis.")
    args = parser.parse_args()
    os.environ.pop("SARVAM_API_KEY", None)  # Only use the project's .env file.
    plan = (HERE / "PLAN.md").read_text(encoding="utf8")
    lines = re.findall(r"^\| [^|]+\|[^|]+\|[^|]+\| “([^”]+)” \|", plan, re.MULTILINE)
    digest = hashlib.sha256("\n".join(lines).encode()).hexdigest()
    if digest != SCRIPT_HASH or len(lines) != len(WINDOWS):
        sys.exit("Narration changed. Verify the approved lines before synthesis.")

    manifest = []
    for i, (text, (start, limit)) in enumerate(zip(lines, WINDOWS, strict=True), 1):
        name = f"{i:02d}.wav"
        # Cue 7 spells out two large counts and uses a longer technical term.
        # Let the narrator set its pace before any local tempo correction.
        body = json.dumps(
            {**speech.VOICE, "text": text, "pace": 1.12 if i == 7 else 1.04},
            sort_keys=True,
        ).encode()
        cache = OUT / "takes" / (hashlib.sha256(body).hexdigest() + ".wav")
        if not cache.exists():
            if not args.generate:
                sys.exit(f"Missing source for cue {i}. Use --generate to synthesize.")
            take = speech.request_take(body)
            speech.duration(take)
            speech.write_atomic(cache, take, overwrite=False)

        raw = cache.read_bytes()
        audio = demo.fit(raw, len(text.split()), limit - start)
        duration = speech.duration(audio)
        end = start + duration
        if end > limit:
            sys.exit(f"Review timing for {name}. Source saved.")
        speech.write_atomic(OUT / name, audio)
        manifest.append(
            {"file": name, "start": start, "duration": duration, "text": text}
        )
        print(
            f"{name}  {speech.duration(raw):.2f}s -> {start:.3f}-{end:.3f}s", flush=True
        )

    speech.write_atomic(OUT / "manifest.json", json.dumps(manifest, indent=2).encode())
    total = sum(item["duration"] for item in manifest)
    print(
        f"{total:.2f}s voiceover, {len(' '.join(lines).split()) * 60 / total:.1f} wpm"
    )


if __name__ == "__main__":
    main()
