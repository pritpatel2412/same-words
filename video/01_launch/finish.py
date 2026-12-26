"""Mux the delivery render, inspect the final bitstream and make the QC sheet.

Run in the private production directory after the offline HyperFrames render.
"""

import json
import re
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
final = here / "final.mp4"


def ffmpeg(*args):
    return subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostdin", "-y", *args],
        capture_output=True,
        text=True,
        check=True,
    ).stderr


def probe(file):
    payload = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", file]
    )
    return json.loads(payload)


def milliseconds(ts):
    h, m, s, ms = map(int, re.split("[:,]", ts))
    return ms + 1000 * (s + 60 * m + 3600 * h)


def check_subtitles():
    cues = []
    for i, block in enumerate(
        (here / "captions.srt").read_text(encoding="utf8").strip().split("\n\n"), 1
    ):
        number, times, *lines = block.splitlines()
        a, b = map(milliseconds, times.split(" --> "))
        assert int(number) == i and 0 <= a < b <= 70000
        assert not cues or a >= cues[-1][1]
        assert max(map(len, lines)) <= 42 and len(lines) <= 2
        cues.append((a, b))
    assert cues[2:5] == [(12600, 14600), (15300, 17940), (18600, 21160)]
    takes = json.loads(Path("vo/manifest.json").read_text())
    for take in takes:
        start, stop = take["start"], take["start"] + take["duration"]
        assert min(abs(a - start * 1000) for a, b in cues) <= 15
        assert min(abs(b - stop * 1000) for a, b in cues) <= 15
    return len(cues)


def main():
    # Keep the HyperFrames video stream intact. Audio is mastered separately.
    ffmpeg(
        "-i",
        "master.mp4",
        "-i",
        "film/assets/mix.wav",
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-map_metadata",
        "-1",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "224k",
        "-ar",
        "48000",
        "-metadata",
        "title=Same Words | The Last Bus",
        "-movflags",
        "+faststart",
        "-t",
        "70",
        final,
    )
    meta = probe(final)
    v, a = meta["streams"]
    assert (v["width"], v["height"], v["codec_name"], v["pix_fmt"]) == (
        1920,
        1080,
        "h264",
        "yuv420p",
    )
    assert v["avg_frame_rate"] == "30/1" and int(v["nb_frames"]) == 2100
    assert (a["codec_name"], a["channels"], a["sample_rate"]) == ("aac", 2, "48000")
    for stream in (v, a):
        assert abs(float(stream["duration"]) - 70) < 0.025
    thumb = probe(here / "thumbnail.png")["streams"][0]
    assert (thumb["width"], thumb["height"]) == (1280, 720)
    levels = ffmpeg(
        "-i",
        final,
        "-vn",
        "-af",
        "loudnorm=I=-14:TP=-1:LRA=11:print_format=json",
        "-f",
        "null",
        "-",
    )
    meter = json.loads(levels[levels.rfind("{") : levels.rfind("}") + 1])
    assert abs(float(meter["input_i"]) + 14) < 0.5
    assert -1.8 <= float(meter["input_tp"]) <= -1
    print(
        "Frames",
        v["nb_frames"],
        "bytes",
        meta["format"]["size"],
        "LUFS",
        meter["input_i"],
        "dBTP",
        meter["input_tp"],
        "captions",
        check_subtitles(),
    )
    ffmpeg(
        "-i",
        final,
        "-vf",
        r"select=not(mod(n\,60)),scale=384:216,tile=5x7",
        "-frames:v",
        "1",
        "-q:v",
        "2",
        "review.jpg",
    )


if __name__ == "__main__":
    main()
