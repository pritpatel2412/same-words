"""Package only the five public deliverables. Keep all originals and the ZIP local."""

import re
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "evidence" / "finale"
FILES = ("final.mp4", "thumbnail.png", "captions.srt", "youtube.md", "post.md")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        assert (HERE / name).is_file()
    post = (HERE / "post.md").read_text(encoding="utf8").strip()
    assert all(
        tag in post
        for tag in ("@SarvamAI", "@SarvamForDevs", "#SarvamYearEndHackathon")
    )
    assert len(re.sub(r"https?://\S+", "x" * 23, post).encode()) <= 280
    kit = (HERE / "youtube.md").read_text(encoding="utf8")
    starts = [
        int(m) * 60 + int(s)
        for m, s in re.findall(r"^(\d{2}):(\d{2}) ", kit, re.MULTILINE)
    ]
    assert len(starts) >= 3 and starts[0] == 0
    assert all(b - a >= 10 for a, b in zip(starts, [*starts[1:], 90], strict=True))
    text = kit + post + (HERE / "captions.srt").read_text(encoding="utf8")
    assert not re.search(
        r"[\w.+-]+@[\w.-]+\.\w+|v\d+[\s:-]*pro\b|preview-[0-9a-f]{8}|api[-_ ]subscription[-_ ]key",
        text,
        re.IGNORECASE,
    )
    dest = OUT / "SAME-WORDS-Finale.zip"
    with zipfile.ZipFile(dest, "w", compression=zipfile.ZIP_STORED) as package:
        for name in FILES:
            package.write(HERE / name, name)
    with zipfile.ZipFile(dest) as package:
        assert package.namelist() == list(FILES)
        assert package.testzip() is None
        assert all(package.read(name) == (HERE / name).read_bytes() for name in FILES)
    print(dest.name, len(FILES), "files verified", dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
