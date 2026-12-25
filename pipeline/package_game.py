import io
import json
import re
import tarfile
from hashlib import sha256
from pathlib import Path

from pipeline.build import AUDIO, CATALOGUE
from pipeline.config import DATA, write_atomic


def package(catalogue: Path, audio: Path, destination: Path) -> int:
    payload = json.loads(catalogue.read_bytes())
    approved = [entry for entry in payload["cases"] if entry["approved"]]
    if not approved:
        raise ValueError("No reviewed cases are approved for public play.")
    files = {clip["file"] for entry in approved for clip in entry["audio"].values()}
    if any(not re.fullmatch(r"[a-f0-9]{32}\.wav", name) for name in files):
        raise ValueError("The catalogue contains an invalid audio filename.")
    entries = {"cases.json": json.dumps({**payload, "cases": approved}, ensure_ascii=False).encode("utf-8")}
    for name in sorted(files):
        clip = (audio / name).read_bytes()
        if name != f"{sha256(clip).hexdigest()[:32]}.wav":
            raise ValueError(f"Approved clip {name} changed. Verify it again before release.")
        entries[f"audio/{name}"] = clip
    content = io.BytesIO()
    with tarfile.open(fileobj=content, mode="w:gz") as archive:
        for name, data in entries.items():
            entry = tarfile.TarInfo(name)
            entry.size = len(data)
            archive.addfile(entry, io.BytesIO(data))
    write_atomic(destination, content.getvalue())
    return len(approved)


if __name__ == "__main__":
    try:
        count = package(CATALOGUE, AUDIO, DATA / "deploy" / "game.tar.gz")
    except (ValueError, FileNotFoundError) as exc:
        raise SystemExit(str(exc)) from None
    print(f"Packaged {count} approved cases for deployment.")
