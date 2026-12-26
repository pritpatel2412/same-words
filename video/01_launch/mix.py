"""Assemble the 70 s Day 1 master from the ignored production takes.

Run after voiceover.py and capture.cjs. Requires the project's NumPy, SciPy,
SoundFile and an FFmpeg executable on PATH. Does not access credentials.
"""

import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parents[2] / "data" / "killtest"
DAY = ROOT / "launch-day1"
SCORE = DAY / "music-56s-7ad6114fee98.wav"
EFFECTS = ROOT / "x-reel-planning" / "production" / "music-6.8s-a558856c9ba9.wav"
MASTER = DAY / "film" / "assets" / "mix.wav"
RATE = 48000
SUSPECTS = (("A", 12.60, 2), ("B", 15.30, 2.64), ("C", 18.60, 2.56))


def frame(seconds):
    return round(seconds * RATE)


def gain(db):
    return 10 ** (db / 20)


def read(path):
    samples, sr = sf.read(path, always_2d=True)
    if sr != RATE:
        samples = resample_poly(samples, RATE, sr, axis=0)
    return samples


def add(mix, at, samples):
    start = frame(at)
    mix[start : start + len(samples)] += samples


def underscore(mix, cues):
    score = read(SCORE)
    assert score.shape == (frame(56), 2)
    # The cue has a natural downbeat at 24 s. The silent listening interlude
    # positions that downbeat on the 38 s verdict. Do not stretch the score.
    bed = np.zeros_like(mix)
    add(bed, 5, score[: frame(7)])
    add(bed, 22, score[frame(8) :])
    t = np.arange(len(bed)) / RATE
    # Ride the quiet ticking opening and the louder second movement separately.
    levels = np.interp(
        t,
        [5, 12, 22, 30, 37.58, 37.99, 38.30, 39, 70],
        [13, 12, 11, 9, 9, -5, -5, -1, -1],
    )
    fade = np.interp(
        t, [5, 5.20, 11.24, 11.90, 22, 22.24, 64.40, 69.95], [0, 1, 1, 0, 0, 1, 1, 0]
    )
    duck = np.zeros(len(t))
    for cue in cues:
        start = cue["start"]
        end = start + cue["duration"]
        env = np.interp(t, [start - 0.34, start, end, end + 0.56], [0, 1, 1, 0])
        duck = np.maximum(duck, env)
    mix += bed * (fade * gain(levels - 6 * duck))[:, None]


def effects(mix):
    fx = read(EFFECTS)

    def accent(signal, at, peak, release, pan=0):
        clip = signal * gain(peak) / np.max(np.abs(signal))
        clip[:144] *= np.linspace(0, 1, 144)[:, None]
        n = frame(release)
        clip[-n:] *= np.linspace(1, 0, n)[:, None]
        clip *= np.sqrt([1 - pan, 1 + pan])
        # Place the transient itself at the click, including any wind-up.
        offset = np.abs(clip).max(axis=1).argmax() / RATE
        add(mix, at - offset, clip)

    tap = resample_poly(fx[frame(3.415) : frame(3.714)], 2, 5, axis=0)
    tap = sosfilt(butter(2, 150, btype="highpass", fs=RATE, output="sos"), tap, axis=0)
    for at, level, pan in (
        (30, -19, -0.32),
        (31.5, -19, 0),
        (33, -19, 0.32),
        (35, -16, -0.32),
        (37.8, -16, 0.16),
        (48, -17, 0),
        (51.5, -18, 0),
    ):
        accent(tap, at, level, 0.075, pan)
    accent(fx[frame(3.365) : frame(6.73)], 38, -15, 0.59)
    accent(fx[frame(0.19) : frame(2.05)], 59, -15, 0.22)


def assemble():
    mix = np.zeros((frame(70), 2))
    cues = json.loads((DAY / "vo" / "manifest.json").read_text())
    assert len(cues) == 6
    underscore(mix, cues)
    effects(mix)
    for cue in cues:
        voice = read(DAY / "vo" / cue["file"])
        assert len(voice) == frame(cue["duration"])
        add(mix, cue["start"], voice * gain(-14.3) / np.sqrt(np.mean(voice**2)))
    # All other stems must be completely absent here. No effect, edit,
    # time stretch or automatic gain change within a suspect's statement.
    assert not mix[: frame(5)].any() and not mix[frame(12) : frame(22)].any()
    for letter, start, seconds in SUSPECTS:
        raw = read(DAY / f"{letter}.wav")
        assert len(raw) == frame(seconds) and raw.shape[1] == 1
        add(mix, start, raw)
    return mix


def meter(samples):
    proc = subprocess.run(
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
            "ebur128=peak=true:framelog=verbose",
            "-f",
            "null",
            "-",
        ],
        input=samples.astype("<f4").tobytes(),
        stderr=subprocess.PIPE,
        check=True,
    )
    summary = proc.stderr.decode(errors="replace").split("Summary:")[-1]
    lu = float(re.search(r"I:\s*([-\d.]+) LUFS", summary)[1])
    tp = float(re.search(r"Peak:\s*([-\d.]+) dBFS", summary)[1])
    return lu, tp


def limit(samples):
    # Look ahead on both channels together. Oversample in short blocks to
    # account for inter-sample peaks without holding the whole film at 192 kHz.
    ceiling = gain(-1.36)
    peaks = np.zeros(len(samples))
    for start in range(0, len(samples), RATE):
        lo, hi = max(0, start - 64), min(len(samples), start + RATE + 64)
        block = resample_poly(samples[lo:hi], 4, 1, axis=0)
        local = abs(block).reshape(-1, 8).max(axis=1)
        peaks[lo:hi] = np.maximum(peaks[lo:hi], local)
    for _, start, seconds in SUSPECTS:
        region = peaks[frame(start) : frame(start + seconds)]
        region[:] = region.max()
    # 7 ms of look-ahead, a longer recovery and no change to stereo balance.
    peak_hold = maximum_filter1d(peaks, frame(0.055), origin=frame(0.020))
    reduction = np.minimum(1, ceiling / np.maximum(peak_hold, 1e-8))
    envelope = uniform_filter1d(reduction, frame(0.012))
    return samples * envelope[:, None]


def main():
    mix = assemble()
    initial, _ = meter(mix)
    level = -14 - initial
    master = limit(mix * gain(level))
    lu, tp = meter(master)
    print(f"Master {lu:.1f} LUFS, {tp:.1f} dBTP. Applied gain {level:+.1f} dB.")
    assert abs(lu + 14) <= 0.25 and tp <= -1.3
    MASTER.parent.mkdir(exist_ok=True, parents=True)
    sf.write(MASTER, master, RATE, subtype="PCM_24")


if __name__ == "__main__":
    main()
