"""Rebuild the approved English narration from the eleven original WAVs.

Use python -I -S -B video/05_finale/narrate.py from the repository root.
Pass --generate to request missing takes from Sarvam. Parameter references
https://docs.sarvam.ai/api-reference/text-to-speech/convert.md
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
# The earlier film's local retiming helper imports our reviewed HTTP client.
spec = importlib.util.spec_from_file_location(
    "demo_voice", HERE.parent / "02_demo" / "voiceover.py"
)
demo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(demo)
speech = demo.speech
OUT = speech.DATA / "killtest" / "finale" / "voice"
SCRIPT_HASH = "5853c1a8960fb8efe8cbd9e357896f64a0981e2dc874f5a27ae1fd7033af8a48"
# Start, latest tail and requested relative pace. Product clips have their
# own reserved windows. All timing corrections apply to narration only.
CUES = (
    (0.40, 3.68, 1.00),
    (4.02, 9.80, 1.08),
    (21.22, 23.62, 1.00),
    (24.00, 30.68, 1.08),
    (31.14, 35.79, 1.06),
    (40.23, 48.80, 1.04),
    (49.02, 57.86, 1.08),
    (58.03, 68.83, 1.08),
    (69.08, 79.71, 1.03),
    (80.00, 84.98, 1.12),
    (85.30, 89.54, 1.02),
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true", help="Allow paid synthesis.")
    args = parser.parse_args()
    os.environ.pop("SARVAM_API_KEY", None)
    plan = (HERE / "PLAN.md").read_text(encoding="utf8")
    lines = re.findall(r"^\| [^|]+\|[^|]+\| “([A-Z][^”]+)” \|", plan, re.MULTILINE)
    if (
        len(lines) != len(CUES)
        or hashlib.sha256("\n".join(lines).encode()).hexdigest() != SCRIPT_HASH
    ):
        sys.exit("Narration changed. Verify the approved script before synthesis.")
    takes = []
    for i, (text, (_, _, pace)) in enumerate(zip(lines, CUES, strict=True), 1):
        # Straight apostrophes clarify the narrator's reading of “we’d”.
        request_text = text.replace("’", "'") if i == 10 else text
        body = json.dumps(
            {**speech.VOICE, "text": request_text, "pace": pace}, sort_keys=True
        ).encode()
        cache = OUT / "takes" / (hashlib.sha256(body).hexdigest() + ".wav")
        if not cache.exists():
            if not args.generate:
                sys.exit(f"Missing source for cue {i}. Use --generate to synthesize.")
            raw = speech.request_take(body)
            speech.duration(raw)
            speech.write_atomic(cache, raw, overwrite=False)
        takes.append(cache.read_bytes())
        print(f"Take {i:02}: {speech.duration(takes[-1]):.2f}s", flush=True)

    manifest = []
    for i, (text, raw, (start, limit, _)) in enumerate(
        zip(lines, takes, CUES, strict=True), 1
    ):
        audio = demo.fit(raw, len(text.split()), limit - start)
        duration = speech.duration(audio)
        end = start + duration
        if end > limit:
            sys.exit(f"Review timing for cue {i}. The raw take is cached.")
        name = f"{i:02d}.wav"
        speech.write_atomic(OUT / name, audio)
        manifest.append(
            {"file": name, "start": start, "duration": duration, "text": text}
        )
        print(f"{name}  {start:.3f}-{end:.3f}s", flush=True)
    speech.write_atomic(OUT / "manifest.json", json.dumps(manifest, indent=2).encode())
    total = sum(item["duration"] for item in manifest)
    print(
        f"{total:.2f}s voiceover, {len(' '.join(lines).split()) * 60 / total:.1f} wpm"
    )


if __name__ == "__main__":
    main()
