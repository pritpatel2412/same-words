"""English narration for the Gujarati demonstration. Run from the repo root.

python -I -S -B video/02_demo/voiceover.py --generate
Omit --generate to reassemble from the original unprocessed takes offline.
https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api
"""

import argparse
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Reuse the reviewed HTTPS client and WAV checks.
sys.path.insert(0, str(HERE.parent / "01_launch"))
import voiceover as speech

OUT = speech.DATA / "killtest" / "day2-film" / "vo"
# Keep the suspect performances completely clear, including their decay.
WINDOWS = (
    (5.08, 12.93),
    (13.06, 20.95),
    (21.12, 25.99),
    (30.08, 35.95),
    (40.02, 44.92),
    (48.04, 52.85),
    (59.10, 66.84),
    (67.20, 74.90),
    (81.08, 89.94),
    (90.10, 95.91),
)


def fit(raw, words, window):
    """Keep a natural pace and avoid pushing a short performance past 1.2x."""
    actual = speech.duration(raw)
    target = min(words * 60 / 140, actual * 1.2, window - 0.055)
    # Use the full available window to minimize acceleration on long takes.
    if actual > window:
        target = window - 0.055
    ratio = actual / target
    if abs(actual - target) < 0.1 and actual <= window:
        return raw
    if ratio > 1.20:
        sys.exit("A cue needs a separate listening pass. Originals are cached.")
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        sys.exit("Install FFmpeg to adjust cue timing.")
    pcm = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            "pipe:0",
            "-af",
            f"atempo={ratio:.6f}",
            "-ac",
            "1",
            "-f",
            "s16le",
            "pipe:1",
        ],
        env={k: os.environ[k] for k in ("SystemRoot", "WINDIR") if k in os.environ},
        input=raw,
        stdout=subprocess.PIPE,
        check=True,
    ).stdout
    output = io.BytesIO()
    with wave.open(output, "wb") as f:
        f.setparams((1, 2, 48000, 0, "NONE", ""))
        f.writeframes(pcm)
    return output.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true", help="Allow billable calls.")
    args = parser.parse_args()
    # This isolated process should read the project file even in a hosted shell.
    os.environ.pop("SARVAM_API_KEY", None)
    plan = (HERE / "PLAN.md").read_text(encoding="utf-8")
    lines = re.findall(r"^\| \d\d:\d\d[^|]*\|[^|]+\| “([^”]+)” \|", plan, re.MULTILINE)
    if (
        len(lines) != len(WINDOWS)
        or "Gujarati" not in lines[1]
        or "I’m going with B." not in lines[6]
        or "Hindi." not in lines[8]
    ):
        sys.exit("Unexpected script. Check the approved demo before synthesis.")
    takes = []
    for i, text in enumerate(lines, 1):
        body = json.dumps(
            {**speech.VOICE, "text": text, "pace": 1.04}, sort_keys=True
        ).encode()
        cache = OUT / "takes" / (hashlib.sha256(body).hexdigest() + ".wav")
        if not cache.exists():
            if not args.generate:
                sys.exit(f"Missing take {i}. Use --generate to synthesize.")
            raw = speech.request_take(body)
            speech.duration(raw)
            speech.write_atomic(cache, raw, overwrite=False)
        takes.append(cache.read_bytes())
        print(f"Original {i:02d}, {speech.duration(takes[-1]):.2f}s", flush=True)
    manifest = []
    for i, (text, (start, end), raw) in enumerate(
        zip(lines, WINDOWS, takes, strict=True), 1
    ):
        audio = fit(raw, len(text.split()), end - start)
        duration = speech.duration(audio)
        if start + duration > end:
            sys.exit(f"Review cue {i} before mixing. The original is cached.")
        name = f"{i:02d}.wav"
        speech.write_atomic(OUT / name, audio)
        manifest.append(
            {"file": name, "start": start, "duration": duration, "text": text}
        )
        print(f"{name}  {start:.2f}-{start + duration:.2f}s")
    speech.write_atomic(OUT / "manifest.json", json.dumps(manifest, indent=2).encode())


if __name__ == "__main__":
    main()
