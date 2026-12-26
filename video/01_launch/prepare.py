"""Prepare the offline HyperFrames project from the recorded demonstration."""

import json
import shutil
import sys
from pathlib import Path

from PIL import Image

here = Path(__file__).resolve().parent
web = here.parents[1] / "web"
film = Path("film")
assets = film / "assets"
assets.mkdir(exist_ok=True, parents=True)
shutil.copyfile(sys.argv[1], assets / "gsap.min.js")
for file in ("inter-latin.woff2", "scenes.webp", "portraits.webp", "mark.svg"):
    shutil.copyfile(web / file, assets / file)

# The static cards are identical between samples of a given speaker.
# Retain actual camera pixels, only deduplicating the two inactive cards.
take = json.loads(Path("playback.json").read_text())
clip = take["clip"]
manifest = {
    "clip": clip,
    "points": json.loads(Path("clicks.json").read_text()),
    "play": [],
}
for i, (start, duration) in enumerate(((12.6, 2), (15.3, 2.64), (18.6, 2.56))):
    speaker = "ABC"[i]
    samples = [s for s in take["frames"] if s["id"] == speaker]
    assert samples[0]["at"] < 0.15 and samples[-1]["at"] > duration - 0.15
    x1, x2 = ((0, 387), (387, 765), (765, 1152))[i]
    files = []
    for n in range(round(duration * 30)):
        sample = min(samples, key=lambda s: abs(s["at"] - n / 30))
        image = Image.open(assets / sample["file"])
        if n == 0:
            image.save(assets / f"base{i}.png")
        tile = image.crop((x1 * 2, 0, x2 * 2, image.height))
        name = f"speaker{speaker}{n}.jpg"
        tile.resize(
            (round(tile.width * 0.8), round(tile.height * 0.8)),
            Image.Resampling.LANCZOS,
        ).save(assets / name, quality=96, subsampling=0)
        files.append(name)
    manifest["play"].append(
        {"start": start, "end": start + duration, "files": files, "x": x1, "w": x2 - x1}
    )

html = (
    """<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Same Words | The Last Bus</title>
<style>
@font-face{font-family:Inter;src:url('assets/inter-latin.woff2');font-weight:100 900}
*{margin:0}body{background:#090909;width:1920px;height:1080px;overflow:hidden}
main,section,canvas{position:absolute;inset:0;width:1920px;height:1080px}
</style>
<script src="assets/gsap.min.js"></script>
</head>
<body>
<main id="main" data-composition-id="main" data-width="1920" data-height="1080"
 data-start="0" data-duration="70" data-fps="30">
<section id="stage" class="clip" data-track-index="0" data-start="0" data-duration="70"
 data-layout-allow-overlap data-layout-allow-overflow>
<canvas id="screen" width="1920" height="1080"></canvas>
</section>
</main>
<script>const capture = """
    + json.dumps(manifest)
    + ";\n"
)
html += (here / "motion.js").read_text(encoding="utf-8") + "</script></body></html>"
(film / "index.html").write_text(html, encoding="utf-8")
