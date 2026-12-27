"""Mix the Day 4 film locally after narrate.py and the original score are ready.

Run .venv/Scripts/python.exe video/04_engine/mix.py in the repository root.
The 104-second music.wav and all generated work files stay in data/killtest/day4.
"""

import json
import subprocess
from math import gcd
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data"
WORK = DATA / "killtest" / "day4"
VOICE = WORK / "voice"
RATE = 48_000
SECONDS = 104
PLAYS = [(11.10, "A", 2.56), (14.18, "B", 2.56), (58.20, "C", 2.72)]
RESTS = [(10.85, 17.0), (57.95, 61.18)]
HEADROOM = -1.46


def n(seconds):
    return round(seconds * RATE)


def gain(db):
    return 10 ** (db / 20)


def read(path):
    audio, rate = sf.read(path, dtype="float32", always_2d=True)
    if rate != RATE:
        step = gcd(rate, RATE)
        audio = resample_poly(audio, RATE // step, rate // step, axis=0)
    assert np.isfinite(audio).all() and np.max(np.abs(audio)) > 0
    return audio


def place(bus, at, x):
    start = n(at)
    assert 0 <= start and start + len(x) <= len(bus)
    bus[start : start + len(x)] += x


def bed(takes):
    """Use the score's clock throughout, with short pre-ducks before each line."""
    track = read(WORK / "music.wav")
    assert track.shape == (n(SECONDS), 2)
    # Establish a consistent level without lifting the score's quieter notes.
    rms = np.sqrt(np.mean(track.reshape(SECONDS * 2, -1) ** 2, axis=1))
    track *= gain(-19.5) / np.quantile(rms, 0.85)
    # Automate at millisecond resolution, then interpolate to the sample grid.
    t = np.arange(SECONDS * 1000 + 1) / 1000
    duck = np.zeros_like(t)
    for cue in takes:
        a = cue["start"]
        b = a + cue["duration"]
        curve = np.interp(t, [a - 0.32, a - 0.055, b, b + 0.59], [0, 1, 1, 0])
        np.maximum(duck, curve, out=duck)
    # Quieter for the verification, dip further on the study result, then resolve.
    ride = np.interp(
        t,
        [
            0,
            2,
            4.8,
            5,
            17.0,
            18,
            57,
            61,
            65,
            75,
            81,
            82,
            85,
            86,
            93.5,
            95.6,
            97,
            100,
            104,
        ],
        [9, 7, 4, 4, 3, 1, 1, -5, -3, -3, -3, 9, 8, 13, 13, 7, 11, 14, 14],
    )
    env = np.interp(t, [0, 0.045, 102.95, 103.96], [0, 1, 1, 0])
    for a, b in RESTS:
        env *= np.interp(t, [a - 0.75, a, b, b + 0.59], [1, 0, 0, 1])
    envelope = env * gain(ride - 9.0 * duck)
    track *= np.interp(np.arange(len(track)) / RATE, t, envelope)[:, None]
    return track


def foley(bus):
    """Original mechanical transients and air sweeps. No borrowed samples."""
    rng = np.random.default_rng(4056)

    def stamp(x, at, level, pan=0):
        x *= gain(level) / np.max(np.abs(x))
        place(bus, at, x[:, None] * np.sqrt([1 - pan, 1 + pan]))

    def contact(at, level, pan, frequency):
        t = np.arange(n(0.14)) / RATE
        # Short key contact, body resonance and a quiet return of the switch.
        band = butter(2, (900, 5500), "bandpass", fs=RATE, output="sos")
        grain = sosfilt(band, rng.standard_normal(len(t)))
        body = np.sin(2 * np.pi * frequency * t) * np.exp(-120 * t)
        x = (grain * np.exp(-365 * t) + body * 0.48) * np.minimum(t / 0.0006, 1)
        x += np.roll(x, n(0.032)) * 0.16
        stamp(x, at, level, pan)

    # Endpoint markers, the line settling into place, and Prism's threshold.
    contact(0.60, -18, -0.30, 640)
    contact(3.16, -18, 0.30, 640)
    contact(28, -22, 0, 445)
    contact(35.5, -22, 0.2, 1070)
    # The three branches and the eventual return to the middle one.
    for at, pan in ((43, -0.45), (43.5, 0), (44, 0.45)):
        contact(at, -20, pan, 570)
    contact(76.0, -20, 0, 570)

    air_filter = butter(2, (350, 4100), "bandpass", fs=RATE, output="sos")
    t = np.arange(n(0.46)) / RATE
    shape = np.exp(-(((t - 0.31) / np.where(t < 0.31, 0.115, 0.052)) ** 2))
    for at, db in (
        (5, -21),
        (25, -25),
        (42, -26),
        (51, -26),
        (71, -24),
        (81, -26),
        (97, -22),
    ):
        air = sosfilt(air_filter, rng.standard_normal(len(t)))
        stamp(air * shape, at - 0.31, db)


def measure(path):
    result = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-nostats",
            "-i",
            path,
            "-vn",
            "-af",
            "loudnorm=I=-14:TP=-1:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        check=True,
    )
    log = result.stderr
    meter = json.loads(log[log.rfind(b"{") : log.rfind(b"}") + 1])
    return float(meter["input_i"]), float(meter["input_tp"])


def protect(audio):
    # 4x true peak detector with stereo-linked lookahead and gentle release.
    peaks = np.empty(len(audio), dtype=np.float32)
    for i in range(0, len(audio), RATE):
        lo, hi = max(0, i - 64), min(len(audio), i + RATE + 64)
        oversampled = resample_poly(audio[lo:hi], 4, 1, axis=0)
        block = np.abs(oversampled).reshape(-1, 8).max(axis=1)
        peaks[i : i + RATE] = block[i - lo : i - lo + RATE]
    held = maximum_filter1d(peaks, n(0.05), origin=n(0.016))
    reduction = np.minimum(1, gain(HEADROOM) / np.maximum(1e-8, held))
    return audio * uniform_filter1d(reduction, n(0.014))[:, None]


def product_audio(bus):
    cases = json.loads((DATA / "cases.json").read_bytes())["cases"]
    case = next(q for q in cases if q["approved"] and q["case"]["id"] == "c03")
    clips = {}
    for at, key, duration in PLAYS:
        record = case["audio"][key]
        assert record["transcript"] == case["case"]["sentence"]
        clip = read(DATA / "audio" / record["file"])
        assert clip.shape == (n(duration), 1)
        assert not bus[n(at - 0.20) : n(at + duration + 0.20)].any(), key
        clips[at] = clip
    return clips


def master(takes):
    mix = bed(takes)
    foley(mix)
    for cue in takes:
        line = read(VOICE / cue["file"])
        assert line.shape == (n(cue["duration"]), 1)
        line *= gain(-15.8) / np.sqrt(np.mean(line**2))
        place(mix, cue["start"], line)

    clips = product_audio(mix)
    peak = max(np.max(np.abs(resample_poly(x, 4, 1, axis=0))) for x in clips.values())
    shared = min(1, gain(HEADROOM) / peak)
    # Measure loudness with the performances in place. Limit the narration
    # and score, then restore all three recordings with one gain at native speed.
    for at, clip in clips.items():
        place(mix, at, shared * clip)
    draft = WORK / "premaster.wav"
    sf.write(draft, mix, RATE, subtype="FLOAT")
    lu, _ = measure(draft)
    track = protect(mix * gain(-14 - lu))
    for at, clip in clips.items():
        track[n(at) : n(at) + len(clip)] = shared * clip

    path = WORK / "master.wav"
    sf.write(path, track, RATE, subtype="PCM_24")
    lu, tp = measure(path)
    assert abs(lu + 14) <= 0.3 and tp <= -1.25, (lu, tp)
    print(
        f"{SECONDS}s | {lu:.2f} LUFS | {tp:.2f} dBTP | product gain {20 * np.log10(shared):.2f} dB"
    )


# Manually phrase the approved English read. Split times are absolute phrase
# boundaries in the eleven recorded takes. Preserve the true onset and tail.
SUBS = [
    [
        (7.25, "A plate of sweets is missing."),
        (None, "Which voice trembles with fear?"),
    ],
    [
        (19.47, "Same words. Both takes last"),
        (22.30, "exactly two point five six seconds."),
        (None, "Where’s the clue?"),
    ],
    [
        (27.86, "Sarvam’s language model drafts a mystery"),
        (None, "with one line for three suspects."),
    ],
    [
        (32.98, "Prism checks the words alone."),
        (37.09, "We reject lines if any emotion\nscores above thirty percent."),
        (None, "Here, the highest was\none point seven percent."),
    ],
    [
        (44.14, "Python picks the culprit"),
        (47.06, "and assigns three different voices."),
        (None, "Only the culprit gets the emotion\nin the clue."),
    ],
    [
        (53.86, "Sarvam’s latest text-to-speech model"),
        (56.12, "records all three parts before you play."),
        (None, "Here’s the third."),
    ],
    [
        (63.46, "Saaras transcribes each recording."),
        (65.95, "All three came back word for word."),
        (68.91, "Across the whole game,\nsixty-eight of seventy-two"),
        (None, "matched after normalization."),
    ],
    [
        (73.64, "C had the widest pitch range."),
        (76.46, "We gave C anger, and B fear."),
        (None, "Did listeners hear what we intended?"),
    ],
    [
        (84.14, "We ran a separate blind test in English."),
        (86.87, "Three listeners each tagged thirty clips"),
        (None, "with the emotion they heard."),
    ],
    [
        (92.83, "Thirty-seven of ninety labels matched."),
        (95.63, "For sadness, just four out of eighteen."),
        (None, "That needs work."),
    ],
    [
        (100.18, "The transcript tells us the words."),
        (101.43, "What do you hear?"),
        (None, "Play a case."),
    ],
]


def timestamp(t):
    seconds, ms = divmod(round(t * 1000), 1000)
    minutes, seconds = divmod(seconds, 60)
    return f"00:{minutes:02}:{seconds:02},{ms:03}"


def captions(takes):
    meaning = "The plate was in front of the idol."
    events = [
        (11.10, 16.74, f"[A, then B in Hindi]\n{meaning}"),
        (57.85, 61.06, f"[C in Hindi]\n{meaning}"),
    ]
    for take, segments in zip(takes, SUBS, strict=True):
        assert " ".join(text.replace("\n", " ") for _, text in segments) == take["text"]
        a = take["start"]
        for b, text in segments:
            b = b if b is not None else take["start"] + take["duration"]
            events.append((a, b, text))
            a = b

    blocks = []
    previous = 0
    for index, (a, b, text) in enumerate(sorted(events), 1):
        assert previous <= a < b <= SECONDS and b - a >= 1, text
        assert len(text.splitlines()) <= 2 and max(map(len, text.splitlines())) <= 42
        assert len(text) / (b - a) < 19, text
        blocks.append(f"{index}\n{timestamp(a)} --> {timestamp(b)}\n{text}\n")
        previous = b
    (HERE / "captions.srt").write_text("\n".join(blocks), encoding="utf8")
    print(f"{len(blocks)} subtitles checked against take text and timing.")


if __name__ == "__main__":
    takes = json.loads((VOICE / "manifest.json").read_bytes())
    captions(takes)
    master(takes)
