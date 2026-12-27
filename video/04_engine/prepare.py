"""Build the offline Day 4 composition from the reviewed WAVs and capture."""

import array
import json
import shutil
import sys
import wave
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT / "data/killtest/day4"
ASSETS = WORK / "film/assets"
ASSETS.mkdir(exist_ok=True, parents=True)


def read(file):
    return json.loads(file.read_text(encoding="utf8"))


def peaks(audio):
    with wave.open(str(ROOT / "data/audio" / audio["file"]), "rb") as recording:
        size = recording.getnframes()
        assert recording.getsampwidth() == 2 and recording.getnchannels() == 1
        assert audio["features"]["duration_s"] == size / recording.getframerate()
        data = array.array("h", recording.readframes(size))
        if sys.byteorder == "big":
            data.byteswap()
    return [
        max(map(abs, data[i * size // 100 : (i + 1) * size // 100])) for i in range(100)
    ]


def main():
    shutil.copyfile(sys.argv[1], ASSETS / "gsap.min.js")
    for font in ("inter-latin.woff2", "noto-devanagari.woff2", "portraits.webp"):
        shutil.copyfile(ROOT / "web" / font, ASSETS / font)
    item = next(
        c
        for c in read(ROOT / "data/cases.json")["cases"]
        if c["case"]["id"] == "c03" and c["approved"]
    )
    case = item["case"]
    snapshot = read(ROOT / "data/lab_snapshot.json")
    test = snapshot["killtest"]
    moods = ["neutral", "happy", "sad", "afraid", "angry"]
    assert [test["by_delivery"][m]["correct"] for m in moods] == [6, 7, 4, 10, 10]
    assert (test["correct"], test["n"], test["listeners_completed"]) == (37, 90, 3)
    assert (snapshot["pipeline"]["wer_exact"], snapshot["pipeline"]["wer_checked"]) == (
        68,
        72,
    )
    assert [(s["id"], s["delivery"]) for s in case["suspects"]] == [
        ("A", "neutral"),
        ("B", "afraid"),
        ("C", "angry"),
    ]
    recordings = read(WORK / "playback.json")
    manifest = {
        "clip": recordings["clip"],
        "points": read(WORK / "clicks.json"),
        "line": case["sentence"],
        "scores": [case["prism"][m] * 100 for m in moods],
        "counts": [test["by_delivery"][m]["correct"] for m in moods],
        "play": [],
    }
    for i, (letter, start) in enumerate(zip("ABC", [11.10, 14.18, 58.20], strict=True)):
        audio = item["audio"][letter]
        assert audio["transcript"] == case["sentence"]
        duration = audio["features"]["duration_s"]
        assert duration == [2.56, 2.56, 2.72][i]
        samples = [f for f in recordings["frames"] if f["id"] == letter]
        assert samples[0]["at"] < 0.18 and samples[-1]["at"] > duration - 0.18
        x1, x2 = [(0, 387), (387, 765), (765, 1152)][i]
        files = []
        # Sample by actual media time, even when browser capture cadence varies.
        for n in range(round(duration * 30)):
            sample = min(samples, key=lambda frame: abs(frame["at"] - n / 30))
            name = f"tile-{letter}{n}.jpg"
            with Image.open(ASSETS / sample["file"]) as frame:
                frame.crop((x1 * 2, 0, x2 * 2, frame.height)).save(
                    ASSETS / name, quality=97, subsampling=0
                )
            files.append(name)
        manifest["play"].append(
            {
                "start": start,
                "end": start + duration,
                "files": files,
                "x": x1,
                "w": x2 - x1,
                "peaks": peaks(audio),
                "range": audio["features"]["pitch_range_semitones"],
            }
        )

    template = (HERE / "film.html").read_text(encoding="utf8")
    data = json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
    html = template.replace("/*CAPTURE*/", data).replace(
        "/*MOTION*/", (HERE / "motion.js").read_text(encoding="utf8")
    )
    (WORK / "film/index.html").write_text(html, encoding="utf8")
    print("Prepared", len(manifest["play"]), "takes,", len(html), "characters")


if __name__ == "__main__":
    main()
