"""Build the approved six English Day 1 cues from cached or new Bulbul takes.

Run with python -I -S -B video/01_launch/voiceover.py. Pass --generate to
request missing takes from Sarvam. No key is needed for a cached rebuild.
https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api
https://docs.sarvam.ai/api-reference/text-to-speech/convert
"""

import argparse
import base64
import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.config import DATA, read_setting, write_atomic

OUT = DATA / "killtest" / "launch-day1" / "vo"
URL = "https://api.sarvam.ai/text-to-speech"
VOICE = {
    "model": "bulbul:v4-flash",
    "speaker": "shubh_en_narration_gentle",
    "language_code": "en-IN",
    "speech_sample_rate": 48000,
    "output_audio_codec": "wav",
    "pace": 1.0,
}
# In seconds. Leave the product audio alone from 12 to 22.
CUES = (
    (
        5.10,
        12,
        (
            "A bag vanished before the last bus arrived. "
            "A witness heard the person responsible answer in anger."
        ),
    ),
    (
        22.35,
        29,
        "You heard the whole statement three times. Which voice sounded angry to you?",
    ),
    (29.45, 38, "In Same Words, you tag what you hear. Then you make your call."),
    (
        38.55,
        48,
        (
            "There’s the verdict. You can solve the case and still disagree "
            "with how the voices were meant to sound."
        ),
    ),
    (
        48.35,
        59,
        (
            "When you’re done, send a friend the same case. "
            "They start fresh, with the same voices and their own guess."
        ),
    ),
    (60.20, 70, "Start with the park bench. See what you hear."),
)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def request_take(body: bytes) -> bytes:
    key = read_setting("SARVAM_API_KEY")
    if not key or not key.isascii() or not key.isprintable():
        sys.exit("Set SARVAM_API_KEY in the repository .env file.")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    request = Request(URL, data=body, headers={"Content-Type": "application/json"})
    request.add_unredirected_header("api-subscription-key", key)
    for attempt in range(3):
        try:
            with opener.open(request, timeout=90) as response:
                payload = json.load(response)
            return base64.b64decode("".join(payload["audios"]), validate=True)
        except HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 2:
                sys.exit(f"Sarvam returned HTTP {exc.code}. Check the TTS settings.")
            time.sleep(2 ** (attempt + 1))
        except (URLError, OSError) as exc:
            kind = type(getattr(exc, "reason", exc)).__name__
            sys.exit(f"Sarvam connection failed ({kind}). No automatic resubmission.")
        except (ValueError, KeyError, TypeError):
            sys.exit("Sarvam did not return decodable audio.")


def duration(wav: bytes) -> float:
    with wave.open(io.BytesIO(wav)) as f:
        if f.getframerate() != 48000 or not f.getnframes():
            sys.exit("Expected a nonempty 48 kHz recording.")
        if len(f.readframes(f.getnframes())) != (
            f.getnframes() * f.getnchannels() * f.getsampwidth()
        ):
            sys.exit("Incomplete WAV. Inspect the cached take before continuing.")
        return f.getnframes() / f.getframerate()


def fit(data: bytes, words: int, available: float) -> bytes:
    """Only adjust timing outside the conversational range or a scene boundary."""
    seconds = duration(data)
    wpm = words * 60 / seconds
    target = seconds if 130 <= wpm <= 150 else words * 60 / 140
    ratio = seconds / min(target, available - 0.2)
    if abs(ratio - 1.0) < 0.001:
        return data
    if not 0.8 <= ratio <= 1.2:
        sys.exit(f"Review timing manually. Requested tempo factor {ratio:.2f}.")
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        sys.exit("FFmpeg is required for local pitch-preserving retiming.")
    # FFmpeg only gets audio bytes. Preserve the raw take for future edits.
    pcm = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            "pipe:0",
            "-af",
            f"atempo={ratio:.5f}",
            "-ac",
            "1",
            "-f",
            "s16le",
            "pipe:1",
        ],
        input=data,
        stdout=subprocess.PIPE,
        check=True,
        env={k: os.environ[k] for k in ("SystemRoot", "WINDIR") if k in os.environ},
    ).stdout
    output = io.BytesIO()
    with wave.open(output, "wb") as f:
        f.setparams((1, 2, 48000, 0, "NONE", ""))
        f.writeframes(pcm)
    return output.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true", help="Allow billable calls.")
    parser.add_argument("--first", action="store_true", help="Audition cue 1 only.")
    args = parser.parse_args()
    records = []
    for index, (start, limit, text) in enumerate(CUES, 1):
        body = json.dumps({**VOICE, "text": text}, sort_keys=True).encode()
        digest = hashlib.sha256(body).hexdigest()
        cache = OUT / "takes" / f"{digest}.wav"
        if not cache.exists():
            if not args.generate:
                sys.exit(f"Missing take {index}. Use --generate to synthesize.")
            audio = request_take(body)
            duration(audio)
            write_atomic(cache, audio, overwrite=False)
        data = fit(cache.read_bytes(), len(text.split()), limit - start)
        seconds = duration(data)
        name = f"{index:02d}.wav"
        write_atomic(OUT / name, data)
        print(
            f"{name}  {start:.2f}-{start + seconds:.2f}s   {seconds:.2f}s   "
            f"{60 * len(text.split()) / seconds:.0f} wpm"
        )
        if start + seconds >= limit:
            sys.exit(f"Retiming needed before {limit}s. The raw take is cached.")
        records.append(
            {"file": name, "start": start, "duration": seconds, "text": text}
        )
        if args.first:
            return
    write_atomic(OUT / "manifest.json", json.dumps(records, indent=2).encode())


if __name__ == "__main__":
    main()
