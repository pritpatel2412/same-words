"""Mix the 90-second launch film offline and write the English captions.

Run .venv/Scripts/python.exe video/05_finale/mix.py after narrate.py.
The 90 s score in data/killtest/finale/music.wav is the original Sound export.
"""

import importlib.util
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data"
WORK = DATA / "killtest" / "finale"
VOICE = WORK / "voice"
# Reuse only meter, sample conversion and linked peak protection. This film
# has its own score, original effect design, timing, recordings and mix.
spec = importlib.util.spec_from_file_location(
    "dsp", HERE.parent / "04_engine" / "mix.py"
)
dsp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dsp)
RATE, n, gain, read, place = dsp.RATE, dsp.n, dsp.gain, dsp.read, dsp.place
SECONDS = 90
PLAYS = [(10.30, "A", 2.40), (13.30, "B", 2.80), (16.70, "C", 3.60), (36.15, "C", 3.60)]
RESTS = [(10.10, 20.55), (36.06, 39.97)]


def music(takes):
    score = read(WORK / "music.wav")
    assert score.shape == (n(SECONDS), 2)
    # Let the closing chord land under the last words. Preserve its pitch,
    # leading attack and decay, moving only the quiet rest at the turnaround.
    score[n(86.75) :] = score[n(83.75) : n(87)].copy()
    score[n(83.75) : n(86.75)] = 0
    t = np.arange(SECONDS * 1000 + 1) / 1000
    duck = np.zeros_like(t)
    for take in takes:
        a = take["start"]
        b = a + take["duration"]
        np.maximum(
            duck, np.interp(t, [a - 0.33, a - 0.05, b, b + 0.5], [0, 1, 1, 0]), out=duck
        )
    # The opening plucks and the sparse finding passage sit well below the
    # stronger bass section in the source. Hold a stable vocal foreground.
    ride = np.interp(
        t,
        [
            0,
            1.85,
            2.0,
            3.8,
            4,
            9,
            22,
            24.9,
            26,
            31,
            32,
            40,
            49,
            56,
            61,
            67,
            70,
            77,
            82,
            84,
            86.7,
            87,
            90,
        ],
        [30, 30, 21, 21, 5, 5, 12, 12, 6, 6, 8, 7, 7, 7, 7, 7, 16, 15, 14, 14, 7, 7, 6],
    )
    env = np.interp(
        t, [0, 0.02, 83.52, 83.75, 86.75, 86.90, 89.26, 89.96], [0, 1, 1, 0, 0, 1, 1, 0]
    )
    for a, b in RESTS:
        env *= np.interp(t, [a - 0.67, a, b, b + 0.43], [1, 0, 0, 1])
    score *= np.interp(np.arange(len(score)) / RATE, t, env * gain(ride - 9 * duck))[
        :, None
    ]
    return score


def effects(bus):
    """A different contact for each UI action. No external sample library."""
    rng = np.random.default_rng(12029)

    def stamp(at, x, level, pan):
        x *= gain(level) / np.max(np.abs(x))
        place(bus, at, x[:, None] * np.sqrt([1 - pan, 1 + pan]))

    def air(t, lo, hi):
        band = butter(2, (lo, hi), "bandpass", fs=RATE, output="sos")
        return sosfilt(band, rng.standard_normal(len(t)))

    def tap(at, level, pan=0, freq=700):
        t = np.arange(n(0.11)) / RATE
        click = air(t, 790, 6200) * np.exp(-420 * t)
        body = np.sin(2 * np.pi * freq * t) * np.exp(-150 * t)
        sound = (0.42 * body + click) * np.minimum(t / 0.00045, 1)
        stamp(at, sound + 0.16 * np.roll(sound, n(0.021)), level, pan)

    # Native player, the three emotion buttons, portrait and accusation.
    tap(9.90, -20, 0.38, 595)
    for at, pan in [(24.9, -0.38), (26.4, 0), (27.90, 0.38)]:
        tap(at, -19, pan)
    tap(29.15, -19, 0.38, 510)
    tap(30.50, -16, 0.31, 395)
    # Low stamp on the verdict, with a quick pitch descent.
    t = np.arange(n(0.40)) / RATE
    stamp(
        31.05,
        np.sin(2 * np.pi * (67 * t + 1.1 * (1 - np.exp(-42 * t))))
        * np.exp(-14 * t)
        * np.minimum(t / 0.003, 1),
        -17,
        0,
    )
    tap(35.90, -23)
    tap(40.65, -18, -0.12, 475)
    tap(40.71, -23, -0.08, 310)
    tap(44, -20, 0.2)
    tap(49.35, -19, 0.27)
    tap(66.75, -20, -0.15)
    for i in range(5):
        tap(74 + i / 2, -24, -0.4 + i * 0.13, 1050)
    for at, level, pan in [
        (4, -27, 0),
        (46.10, -22, 0.31),
        (69, -28, -0.15),
        (82, -24, 0.05),
        (85.5, -22, 0),
    ]:
        t = np.arange(n(0.43)) / RATE
        shape = np.exp(-(((t - 0.275) / np.where(t < 0.275, 0.092, 0.042)) ** 2))
        stamp(at - 0.275, air(t, 320, 3600) * shape, level, pan)


def performances():
    cases = json.loads((DATA / "cases.json").read_bytes())["cases"]
    case = next(q for q in cases if q["approved"] and q["case"]["id"] == "c07")
    assert case["case"]["sentence"] == "बोतल पत्थर के ऊपर रखी थी।"
    clips = {}
    for at, key, duration in PLAYS:
        record = case["audio"][key]
        assert record["wer"] == 0
        take = read(DATA / "audio" / record["file"])
        assert take.shape == (n(duration), 1)
        clips[at] = take
    return clips


def master(takes):
    mix = music(takes)
    effects(mix)
    for cue in takes:
        line = read(VOICE / cue["file"])
        assert line.shape == (n(cue["duration"]), 1)
        line *= gain(-15.7) / np.sqrt(np.mean(line**2))
        line[: n(0.001), 0] *= np.linspace(0, 1, n(0.001))
        place(mix, cue["start"], line)
    for a, b in RESTS:
        assert not mix[n(a) : n(b)].any()
    clips = performances()
    peak = max(np.max(np.abs(resample_poly(x, 4, 1, axis=0))) for x in clips.values())
    shared = min(1, gain(dsp.HEADROOM) / peak)
    for at, clip in clips.items():
        place(mix, at, shared * clip)
    premaster = WORK / "premaster.wav"
    sf.write(premaster, mix, RATE, subtype="FLOAT")
    lu, _ = dsp.measure(premaster)
    track = dsp.protect(mix * gain(-14 - lu))
    # Restore each complete recording after limiting. Their relative levels,
    # timing and dynamics are unchanged, including C's quiet pause.
    for at, clip in clips.items():
        track[n(at) : n(at) + len(clip)] = shared * clip
    assert np.array_equal(track[n(16.70) : n(20.30)], track[n(36.15) : n(39.75)])
    assert np.isfinite(track).all() and np.max(np.abs(track)) < 1
    master_path = WORK / "master.wav"
    sf.write(master_path, track, RATE, subtype="PCM_24")
    aac = WORK / "check.m4a"
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-y",
            "-i",
            master_path,
            "-c:a",
            "aac",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-b:a",
            "224k",
            aac,
        ],
        check=True,
    )
    print(f"{SECONDS}s · performance gain {20 * np.log10(shared):.2f} dB")
    for file in [master_path, aac]:
        lu, tp = dsp.measure(file)
        print(f"{file.name} · {lu:.2f} LUFS · {tp:.2f} dBTP")
        assert abs(lu + 14) < 0.35 and -1.65 <= tp <= -1.0


# Phrasing follows the recorded takes. Ends marked None use the measured tail.
SUBS = [
    [(None, "Three suspects. Exactly the same words.")],
    [
        (6.33, "A bottle vanished by the river."),
        (None, "A witness says whoever took it\nsounded sad."),
    ],
    [(None, "Who would you pick?")],
    [
        (26.32, "I’m tagging A as angry,"),
        (29.16, "B as happy, and C as sad."),
        (None, "Let’s go with C."),
    ],
    [(32.81, "It was C."), (None, "Listen to the pause in that last line.")],
    [
        (42.10, "Here’s my scorecard."),
        (43.95, "If I send you this link,"),
        (45.89, "you get the same case,"),
        (None, "with none of my answers."),
    ],
    [
        (51.22, "We built Same Words to test"),
        (54.01, "Sarvam’s latest text-to-speech model."),
        (None, "Every guess tells us how\nthe performance came across."),
    ],
    [
        (62.36, "The text-only Reader solved\nthree of eight cases."),
        (64.36, "With voices and a witness clue,"),
        (67.13, "six of eight first guesses were right."),
        (None, "That’s a small sample."),
    ],
    [
        (70.76, "But look at sadness."),
        (72.72, "Across these Hindi cases,"),
        (76.64, "seven labels were for voices\nmeant to sound sad."),
        (None, "Five of those labels were neutral."),
    ],
    [
        (82.50, "That’s the part we’d test next."),
        (None, "When does sadness sound neutral?"),
    ],
    [(None, "Play a case and tell us what you hear.")],
]


def captions(takes):
    gloss = "The bottle was on the stone."
    events = [
        (10.30, 20.30, f"[A, B and C in Hindi]\n{gloss}"),
        (36.15, 39.75, f"[C in Hindi, replay]\n{gloss}"),
    ]
    for cue, segments in zip(takes, SUBS, strict=True):
        assert " ".join(s.replace("\n", " ") for _, s in segments) == cue["text"]
        a = cue["start"]
        for b, phrase in segments:
            b = b or cue["start"] + cue["duration"]
            events.append((a, b, phrase))
            a = b
    blocks = []
    prev = 0
    for index, (a, b, phrase) in enumerate(sorted(events), 1):
        assert prev <= a < b <= SECONDS and b - a >= 1
        assert (
            len(phrase.splitlines()) <= 2 and max(map(len, phrase.splitlines())) <= 42
        )
        assert len(phrase) / (b - a) < 19, phrase
        blocks.append(f"{index}\n{dsp.timestamp(a)} --> {dsp.timestamp(b)}\n{phrase}\n")
        prev = b
    (HERE / "captions.srt").write_text("\n".join(blocks), encoding="utf8")
    print(f"{len(blocks)} captions checked against narration.")


if __name__ == "__main__":
    takes = json.loads((VOICE / "manifest.json").read_bytes())
    captions(takes)
    master(takes)
