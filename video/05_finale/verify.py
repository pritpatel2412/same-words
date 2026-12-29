"""Check the display clock and the track that reached the MP4, including the replay."""

import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / "data/killtest/finale"


def decode(*args):
    return subprocess.check_output(
        ["ffmpeg", "-nostdin", "-v", "error", "-xerror", *args], cwd=WORK
    )


def verify(video, fps, skip):
    raw = decode(
        "-ss",
        str(skip),
        "-i",
        video,
        "-an",
        "-vf",
        "scale=192:108:flags=area",
        "-pix_fmt",
        "gray",
        "-f",
        "rawvideo",
        "-",
    )
    frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 108, 192)
    assert len(frames) == 90 * fps
    # Detect a missing opening, individual black frames or assets that never
    # loaded on one of the interleaved browser workers.
    blank = np.flatnonzero(np.max(frames, axis=(1, 2)) < 70)
    assert not blank.size, blank[:20]
    title = frames[: 3 * fps]
    assert (title[:, 11:25] > 170).sum(axis=(1, 2)).min() > 100
    assert (title[:, 34:87] > 45).sum(axis=(1, 2)).min() > 350
    step = np.abs(np.diff(frames.astype(np.int16), axis=0)).mean(axis=(1, 2))
    assert (step[: 3 * fps - 1] < 12).all(), "Check opening for flicker"
    print(
        len(frames),
        "decoded, no missing frames. Opening max luma step",
        round(step[: 3 * fps - 1].max(), 3),
    )


def check_audio(video):
    def pcm(path):
        data = decode("-i", path, "-vn", "-ac", "1", "-ar", "48000", "-f", "f32le", "-")
        return np.frombuffer(data, dtype="<f4")[: 90 * 48000]

    actual, audition = pcm(video), pcm("check.m4a")
    assert len(actual) == 90 * 48000
    assert np.array_equal(actual, audition), "Listen again to revised soundtrack"
    original = pcm("master.wav")
    for start, duration in [(10.30, 2.40), (13.30, 2.80), (16.70, 3.60), (36.15, 3.60)]:
        i, j = round(start * 48000), round((start + duration) * 48000)
        score = np.corrcoef(original[i:j], actual[i:j])[0, 1]
        print(f"{start:.2f} s waveform correlation with original mix {score:.5f}")
        assert score > 0.99


if __name__ == "__main__":
    if "--draft" in sys.argv:
        verify("rough.mp4", 6, 2)
    else:
        final = HERE / "final.mp4"
        verify(final, 30, 0)
        check_audio(final)
