"""Mux the finale master. Trim the warm-up, audit the delivery and build a review sheet."""

import itertools
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / "data/killtest/finale"
FINAL = HERE / "final.mp4"


def run(*args):
    return subprocess.run(
        args,
        cwd=WORK,
        check=True,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    ).stdout


def probe(file):
    return json.loads(
        run(
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            file,
        )
    )


def seconds(t):
    hh, mm, ss = t.replace(",", ".").split(":")
    return int(hh) * 3600 + int(mm) * 60 + float(ss)


def check_cues():
    srt = (HERE / "captions.srt").read_text(encoding="utf8")
    times = [
        (seconds(a), seconds(b)) for a, b in re.findall(r"([\d:,]+) --> ([\d:,]+)", srt)
    ]
    assert 16 <= len(times) <= 44
    assert all(b - a >= 1 and b <= 90 for a, b in times)
    assert all(n[0] >= p[1] for p, n in itertools.pairwise(times))
    takes = json.loads((WORK / "voice/manifest.json").read_bytes())
    for v in takes:
        assert min(abs(v["start"] - a) for a, b in times) < 0.001
        assert min(abs(v["start"] + v["duration"] - b) for a, b in times) < 0.001
    for start, stop in [(10.30, 12.70), (13.30, 16.10), (16.70, 20.30), (36.15, 39.75)]:
        assert any(a <= start + 0.12 and b >= stop - 0.12 for a, b in times)
    return len(times)


def main():
    ff = ["ffmpeg", "-hide_banner", "-nostdin", "-y"]
    picture = probe("picture.mp4")["streams"][0]
    assert int(picture["nb_frames"]) == 2760
    # Trim the composition's two seconds of preroll on an IDR boundary.
    run(
        *ff,
        "-ss",
        "2",
        "-i",
        "picture.mp4",
        "-i",
        "master.wav",
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-map_metadata",
        "-1",
        "-t",
        "90",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "224k",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        FINAL,
    )
    v, a = probe(FINAL)["streams"]
    assert (v["codec_name"], v["pix_fmt"], v["width"], v["height"]) == (
        "h264",
        "yuv420p",
        1920,
        1080,
    )
    assert v["avg_frame_rate"] == "30/1" and int(v["nb_frames"]) == 2700
    assert (a["codec_name"], a["sample_rate"], a["channels"]) == ("aac", "48000", 2)
    for s in [a, v]:
        assert (
            abs(float(s["duration"]) - 90) < 0.01 and abs(float(s["start_time"])) < 0.01
        )
    thumb = probe(HERE / "thumbnail.png")["streams"][0]
    assert (thumb["width"], thumb["height"]) == (1280, 720)
    audio = run(
        *ff,
        "-i",
        FINAL,
        "-vn",
        "-af",
        "loudnorm=I=-14:TP=-1:print_format=json",
        "-f",
        "null",
        "-",
    )
    meter = json.loads(audio[audio.rfind("{") : audio.rfind("}") + 1])
    assert (
        abs(float(meter["input_i"]) + 14) < 0.5
        and -1.9 <= float(meter["input_tp"]) <= -1
    )
    print(
        "frames",
        v["nb_frames"],
        "seconds",
        v["duration"],
        "bytes",
        FINAL.stat().st_size,
        "LUFS",
        meter["input_i"],
        "dBTP",
        meter["input_tp"],
        "captions",
        check_cues(),
    )
    scan = run(
        *ff,
        "-i",
        FINAL,
        "-an",
        "-vf",
        r"blackdetect=d=0.01:pix_th=0.025:pic_th=0.985,select=not(mod(n\,60)),scale=320:180,tile=5x9",
        "-frames:v",
        "1",
        "-q:v",
        "2",
        "final-sheet.jpg",
    )
    assert "black_start:" not in scan and "error while decoding" not in scan.lower()
    tail = run(
        *ff,
        "-i",
        FINAL,
        "-an",
        "-vf",
        "blackdetect=d=0.02:pix_th=0.025:pic_th=0.985",
        "-f",
        "null",
        "-",
    )
    assert "black_start:" not in tail and "error while decoding" not in tail.lower()


if __name__ == "__main__":
    main()
