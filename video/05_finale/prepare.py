"""Verify the finale evidence and pack local game and report pixels for offline playback."""

import array
import json
import shutil
import sys
import wave
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT / "data/killtest/finale"
ASSETS = WORK / "film/assets"


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def describe(clip):
    with wave.open(str(ROOT / "data/audio" / clip["file"]), "rb") as f:
        assert f.getsampwidth() == 2 and f.getnchannels() == 1
        n = f.getnframes()
        duration = n / f.getframerate()
        assert duration == clip["features"]["duration_s"]
        data = array.array("h", f.readframes(n))
    if sys.byteorder == "big":
        data.byteswap()
    return duration, [
        max(map(abs, data[n * i // 128 : n * (i + 1) // 128])) for i in range(128)
    ]


def main():
    game = read(WORK / "game.json")
    proof = read(WORK / "proof.json")
    result = read(HERE / "evidence.json")
    assert result["solved"] == result["reader"]["listeners"]
    assert (result["sad"]["n"], result["sad"]["counts"]["neutral"]) == (7, 5)
    assert result["caseId"] == "c07" and result["portraits"] == [0, 1, 2]
    item = next(
        r
        for r in read(ROOT / "data/cases.json")["cases"]
        if r["approved"] and r["case"]["id"] == result["caseId"]
    )
    assert item["case"]["culprit"] == "C"
    assert [s["delivery"] for s in item["case"]["suspects"]] == [
        "angry",
        "happy",
        "sad",
    ]
    shots = [
        "scene",
        "heardAll",
        "tagA",
        "tagB",
        "tagC",
        "ready",
        "verdict",
        "replayVerdict",
        "closed",
        "score",
        "copied",
        "friend",
        "park",
        "lab",
        "pipeline",
        "perform",
        "reader",
        "report",
        "sad",
    ]
    for name in shots:
        with Image.open(ASSETS / (name + ".jpg")) as frame:
            assert frame.size == (3840, 2160), name
    for name in (
        "inter-latin.woff2",
        "noto-devanagari.woff2",
        "portraits.webp",
        "mark.svg",
    ):
        shutil.copyfile(ROOT / "web" / name, ASSETS / name)
    shutil.copyfile(sys.argv[1], ASSETS / "gsap.min.js")
    manifest = {
        "shots": shots,
        "evidence": result,
        "points": game["points"],
        "boxes": game["boxes"],
        "proof": proof["shots"],
        "line": item["case"]["sentence"],
        "play": [],
    }
    clip = game["clip"]
    for i, letter in enumerate("ABC"):
        start = [10.30, 13.30, 16.70][i]
        duration, peaks = describe(item["audio"][letter])
        assert duration == [2.4, 2.8, 3.6][i]
        samples = [row for row in game["frames"] if row["id"] == letter]
        assert len(samples) >= 8 * duration
        assert samples[0]["at"] < 0.2 and samples[-1]["at"] > duration - 0.2
        # Hold the correct native player frame by media time, independent of
        # browser capture speed. Reuse identical samples across adjacent frames.
        x1, x2 = [(0, 387), (387, 765), (765, 1152)][i]
        files, seen = [], {}
        for frame in range(round(duration * 30)):
            src = min(samples, key=lambda f: abs(f["at"] - frame / 30))["file"]
            if src not in seen:
                name = f"active-{letter}-{len(seen)}.jpg"
                with Image.open(ASSETS / src) as im:
                    assert im.size == (clip["width"] * 2, clip["height"] * 2)
                    im.crop((x1 * 2, 0, x2 * 2, im.height)).save(
                        ASSETS / name, quality=97, subsampling=0
                    )
                    if i == 0 and not seen:
                        im.crop((1990, 8, 2298, 148)).save(
                            ASSETS / "playing.jpg", quality=98
                        )
                seen[src] = name
            files.append(seen[src])
        manifest["play"].append(
            {
                "start": start,
                "duration": duration,
                "files": files,
                "peaks": peaks,
                "x": clip["x"] + x1,
                "y": clip["y"],
                "w": x2 - x1,
                "h": clip["height"],
            }
        )
    index = (HERE / "film.html").read_text(encoding="utf8")
    index = index.replace(
        "/*CAPTURE*/", json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
    )
    index = index.replace("/*MOTION*/", (HERE / "motion.js").read_text(encoding="utf8"))
    (WORK / "film/index.html").write_text(index, encoding="utf8")
    print(
        len(shots),
        "screens,",
        sum(len(set(t["files"])) for t in manifest["play"]),
        "player frames",
    )


if __name__ == "__main__":
    main()
