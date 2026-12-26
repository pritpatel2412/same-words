"""Day 2 · master the approved Gujarati demo using only local audio.

From the project root, using the letter in the recorded verdict, run
.venv/Scripts/python.exe video/02_demo/mix.py --replay B
"""

import argparse
import json
import subprocess
from math import gcd
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parents[2] / "data" / "killtest"
DAY = ROOT / "day2-film"
MASTER = DAY / "film" / "assets" / "mix.wav"
FX = ROOT / "x-reel-planning" / "production" / "music-6.8s-a558856c9ba9.wav"
RATE = 48000
DURATION = 96
LENGTHS = {"A": 3.12, "B": 2.96, "C": 2.72}
MARGIN = 0.12
PERFORMANCES = [(26.20, "A"), (36.30, "B"), (45.10, "C"), (53.00, "B"), (56.18, "C")]
REPLAY_AT = 75.25
REVEAL = 67.0
TAPS = (
    (13.6, -21, -0.12),
    (18.6, -20, 0.21),
    (34.8, -19, -0.33),
    (44.4, -19, 0),
    (50.5, -19, 0.33),
    (62.6, -18, 0),
    (66.75, -18, 0.15),
    (82.6, -21, 0),
    (86.65, -20, -0.15),
)
# Time and amplitude breakpoints. Let the game carry the middle listening section.
BED_RESTS = [
    (26.02, 29.47),
    (36.14, 39.40),
    (44.95, 47.97),
    (52.86, 59.05),
    (75.08, 78.38),
]
RIDES = [0, 4, 4.95, 26, 29, 59, 66.6, 67, 69, 74, 78, 80.5, 81, 90, 93, 96]
GAINS = [9, 9, -1, -1, 8, 8, 9, -4, -2, -2, 2, 2, -1, -1, 0, 0]


def frame(t: float) -> int:
    return round(t * RATE)


def gain(db: float | np.ndarray) -> float | np.ndarray:
    return 10 ** (db / 20)


def read(path: Path) -> np.ndarray:
    data, rate = sf.read(path, always_2d=True)
    if rate != RATE:
        common = gcd(rate, RATE)
        data = resample_poly(data, RATE // common, rate // common, axis=0)
    assert np.isfinite(data).all() and np.max(np.abs(data)) > 0
    return data


def add(track: np.ndarray, start: float, signal: np.ndarray) -> None:
    i = frame(start)
    assert i >= 0 and i + len(signal) <= len(track)
    track[i : i + len(signal)] += signal


def underscore(cues: list[dict]) -> np.ndarray:
    score = read(DAY / "score.wav")
    assert score.shape == (frame(DURATION), 2)
    t = np.arange(len(score)) / RATE
    # Save the first soft note for the third portrait in the opening.
    score[frame(0.6) : frame(4.3)] = score[: frame(3.7)].copy()
    score[: frame(0.6)] = 0
    envelope = np.interp(t, [0, 95.4, 95.95], [1, 1, 0])
    for a, b in BED_RESTS:
        envelope *= np.interp(t, [a - 0.65, a, b, b + 0.6], [1, 0, 0, 1])
    duck = np.zeros_like(t)
    for cue in cues:
        a = cue["start"]
        b = a + cue["duration"]
        curve = np.interp(t, [a - 0.28, a, b, b + 0.42], [0, 1, 1, 0])
        np.maximum(duck, curve, out=duck)
    level = np.interp(t, RIDES, GAINS)
    return score * (envelope * gain(level - 7.0 * duck))[:, None]


def effects(bus: np.ndarray) -> None:
    fx = read(FX)

    def place(clip: np.ndarray, at: float, db: float, pan: float = 0) -> None:
        # Anchor the transient at cursor contact, preserving its leading edge.
        signal = clip * gain(db) / np.max(np.abs(clip))
        fade = min(frame(0.065), len(signal) // 3)
        signal[:144] *= np.linspace(0, 1, 144)[:, None]
        signal[-fade:] *= np.linspace(1, 0, fade)[:, None]
        signal *= np.sqrt([1 - pan, 1 + pan])
        peak = np.abs(signal).max(axis=1).argmax()
        add(bus, at - peak / RATE, signal)

    tap = resample_poly(fx[frame(3.415) : frame(3.714)], 2, 5, axis=0)
    tap = sosfilt(butter(2, 155, btype="highpass", fs=RATE, output="sos"), tap, axis=0)
    for at, level, pan in TAPS:
        place(tap, at, level, pan)
    place(fx[frame(3.365) : frame(6.73)], REVEAL, -18)


def levels(audio: np.ndarray) -> tuple[float, float]:
    process = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-nostats",
            "-f",
            "f32le",
            "-ac",
            "2",
            "-ar",
            str(RATE),
            "-i",
            "pipe:0",
            "-af",
            "loudnorm=I=-14:TP=-1.4:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        input=audio.astype("<f4").tobytes(),
        stderr=subprocess.PIPE,
        check=True,
    )
    log = process.stderr
    meter = json.loads(log[log.rfind(b"{") : log.rfind(b"}") + 1])
    return float(meter["input_i"]), float(meter["input_tp"])


def protect_peaks(audio: np.ndarray) -> np.ndarray:
    # Shared stereo true-peak limiter. Overlap each one-second block to
    # eliminate false detection caused by filter padding at block boundaries.
    peaks = np.zeros(len(audio))
    for start in range(0, len(audio), RATE):
        lo, hi = max(0, start - 64), min(len(audio), start + RATE + 64)
        block = resample_poly(audio[lo:hi], 4, 1, axis=0)
        peaks[lo:hi] = np.maximum(peaks[lo:hi], abs(block).reshape(-1, 8).max(axis=1))
    hold = maximum_filter1d(peaks, frame(0.055), origin=frame(0.020))
    applied = np.minimum(1, gain(-1.42) / np.maximum(hold, 1e-8))
    return audio * uniform_filter1d(applied, frame(0.012))[:, None]


def main(replay: str) -> None:
    takes = json.loads((DAY / "vo" / "manifest.json").read_text())
    mix = underscore(takes)
    effects(mix)
    for cue in takes:
        raw = read(DAY / "vo" / cue["file"])
        assert frame(cue["duration"]) == len(raw)
        voice = raw * gain(-14.6) / np.sqrt(np.mean(raw**2))
        add(mix, cue["start"], voice)

    clips = {side: read(DAY / f"{side}.wav") for side in LENGTHS}
    for side, clip in clips.items():
        assert clip.shape == (frame(LENGTHS[side]), 1)
    plays = [*PERFORMANCES, (REPLAY_AT, replay)]
    for start, side in plays:
        window = slice(frame(start - MARGIN), frame(start + LENGTHS[side] + MARGIN))
        assert not mix[window].any(), f"Overlap at {start} s"
        add(mix, start, clips[side])

    # Use the same gain across all three original performances and replays.
    # Restore the game clips at fixed gain after peak limiting the voiceover.
    lu, _ = levels(mix)
    normal = gain(-14 - lu)
    peak = max(abs(resample_poly(clip, 4, 1, axis=0)).max() for clip in clips.values())
    uniform = min(normal, gain(-1.42) / peak)
    master = protect_peaks(mix * normal)
    for start, side in plays:
        clip = clips[side]
        master[frame(start) : frame(start) + len(clip)] = clip * uniform

    lu, tp = levels(master)
    assert abs(lu + 14) < 0.26 and tp <= -1.3, (lu, tp)
    MASTER.parent.mkdir(parents=True, exist_ok=True)
    sf.write(MASTER, master, RATE, subtype="PCM_24")
    print(
        f"96 s, {lu:.2f} LUFS, {tp:.2f} dBTP, clip gain {20 * np.log10(uniform):.2f} dB"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--replay", choices=list(LENGTHS), required=True)
    main(parser.parse_args().replay)
