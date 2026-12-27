# On-screen fact register

## Day 4 · befec07

The [Day 4 evidence register](04_engine/AUDIT.md#facts-for-the-edit) covers the Hindi case, WAV measurements, Prism scores, transcript counts, pitch ranges and completed English pilot. Use the updated pilot figures below for new work.

## Original audit

Audit source is checkout **87ebb28** and its related approved local catalogue. Use the same framing as the evidence. Refresh counts before filming or release. Read-only checks on the public site on 2026-12-26 UTC returned the same 24-round, 10-language catalogue. The Last Bus served three audio identifiers that match local SHA-256 prefixes. Its pre-guess payload did not expose a verdict.

## Day 1

The filmed run solves **1 of 1** cases, matches **2 of 3** emotions, and uses **1** spoken language. These are one local demonstration's results. The source is the recorded game response shown at 0:38–0:50, with the original captures at `data/killtest/launch-day1/film/assets/verdict.png` and `score.png`. The choices in [capture.cjs](01_launch/capture.cjs) reproduce the run on the approved catalogue. Keep these numbers separate from player research.

| Screen fact or value | Provenance | Use |
| --- | --- | --- |
| Three suspects, one shared statement | [Case schema](../pipeline/schema.py) and live `GET /api/cases/c02`. The response has one `sentence` and three entries in `suspects`. [Lineup](evidence/walkthrough/13-listen-all-A.png) | Opening premise |
| The Last Bus. “बैग सीट के पीछे रखा था।” / “The bag was behind the seat.” | [Case scene](../api/scenes.py), `data/cases.json` case `c02`, [English clue and Hindi statement](evidence/walkthrough/10-last-bus-opening.png). English is the editorial translation of the visible statement | Hold the translation over all three clips |
| A witness heard an angry reply | [English clue mapping](../web/locale.js) · [Case screen](evidence/walkthrough/10-last-bus-opening.png) | Fictional clue for this case |
| A **2.00 s**, B **2.64 s**, C **2.56 s**. **7.20 s** total before gaps. All three at **0%** normalized WER | Actual WAV frame count divided by sample rate and `data/cases.json → c02 → audio.*.wer`. Use the WAV command below. The app rounds countdowns to whole seconds | Timing reference. Omit the stats from Day 1 overlays |
| Five emotion labels | [Delivery schema](../pipeline/schema.py) and `GET /api/cases/c02 → options`. In the frame, Neutral, Happy, Sad, Afraid, Angry | Shown organically on the cards |
| Verdict, matched emotions, and personal score | `POST /api/guess` returns `culprit` and `matched`. `POST /api/score` reads stored first guesses and returns `solved`, `played`, `matches`, `voices`, and `languages`. [Verdict](../api/game.py) · [Score](../api/score.py) | Record the actual value of the filmed playthrough. Label the score as the demo round and keep QA totals out |
| The built-in “10 languages” chip | [Locale source](../web/locale.js) · [Wars grouping](../api/language_wars.py) | Links to the park-bench language collection. It does not mean The Last Bus has ten voice variants |

## Verified catalogue and pipeline

| Candidate claim | Result and evidence | Limit |
| --- | --- | --- |
| Game size | **8** base mysteries, **24** approved playable language-specific rounds, **72** released WAVs. **8** Hindi and **8** Gujarati rounds. **8** other languages have **1** park-bench variant each. `/api/cases` and hash-checked local catalogue. [Catalogue screens](evidence/catalogue) | One mystery in **10** spoken languages. There are **3** game interface languages (Hindi, Gujarati, English). Current catalogue is all Level **1** |
| Saaras round-trip check | **68 of 72** released clips had exact normalized transcripts. **4** had a nonzero WER up to **20%**, below a **25%** limit. `/api/lab → pipeline.{wer_checked, wer_exact, wer_max}`; approved clip WER in `data/cases.json`; [Verifier](../pipeline/verify.py) · [Lab snapshot](../data/lab_snapshot.json) | A speech-to-text comparison after normalization. WER does not by itself prove what a human listener heard or why a mismatch happened |
| Location of the four WER deviations | `c04` Hindi and `c06` Hindi, each **1/6**. `c16` Kannada and `c19` Odia, each **1/5**. Reproduce with the WAV/metadata command | Use the displayed language and denominator. Preserve actual text in the shot |
| Prism gate | Limit **0.30** on the largest of four non-neutral scores. Largest approved score **0.0312** across **24** checked text records. **10/10** curated neutral passed, **10/10** curated emotional rejected at that threshold. `/api/lab → pipeline, calibration`, [Gate](../pipeline/gate.py) · [Lab snapshot](../data/lab_snapshot.json) | Curated calibration and one shipped catalogue. Avoid claims of universal neutrality or population accuracy |
| Audio features | **5** aggregate measures in Lab, **4** measures in the local verdict when present. [Extraction](../pipeline/acoustics.py) · [Lab UI](../web/lab.js) · [Verdict proof](../web/proof.js) | Differences in signal characteristics do not establish recognizability or deception |
| Sarvam products with implementation evidence | **6** integrations in the checkout. 105B drafts cases, Prism gates text, Translate adapts the shared statement, expressive Bulbul performs it, Saaras checks words, Token Factory supplies a transcript-only control. [Draft/Prism](../pipeline/case_services.py) · [Translate](../pipeline/languages.py) · [TTS](../pipeline/render.py) · [Saaras](../pipeline/verify.py) · [Reader](../pipeline/reader.py) | Refer to the recorded voices as **Sarvam’s latest TTS model** in public material. Separate stored evidence from live request-time calls |
| Cue duration | A pause variant adds **420 ms** at the local sample rate. [Transformation](../api/cues.py) | Pending a clean repeatable browser path for film use. The advertised **+4 dB** variant failed the local check |

## Audience and experiment counts

| Candidate claim | Result and evidence | Limit |
| --- | --- | --- |
| Reader score | **3/8** (**37.5%**) from **one** transcript-only run on `c01–c08`. **95% Wilson interval 13.7–69.4%**. [Snapshot](../data/reader_snapshot.json) · [Result math](../api/reader.py) · [Interval math](../api/statistics.py) | The baseline is **1/3** (**33.3%**) under uniform random guessing. Eight cases cannot establish performance above chance |
| English pilot · updated at befec07 | **37/90** labels matched (**41.1%**). Three listeners each tagged 30 clips. Neutral **6/18**, happy **7/18**, sad **4/18**, afraid **10/18**, angry **10/18**. Decision **replan**. [Snapshot](../data/lab_snapshot.json) · [Trial math](../pipeline/trial.py) | This replaces the earlier interim 12/30 result. Keep the pilot separate from live guesses and the Hindi case. |
| Public report sample at audit | **6** first guesses across **4** browser sessions, all **4** unclassified by the traffic heuristic. Public `GET /api/report` returned these at **2026-12-26 02:14 UTC**. `players` is the legacy API field name for distinct sessions | Audit context only. Exclude from launch footage and human-vs-model conclusions. No verified audience count |
| Report calculations | First guess per session and round. **3** labels per verdict. The UI flags observations below **20** as early and uses descriptive **95%** Wilson intervals. [Grouping and interval](../api/statistics.py) · [UI](../web/report.js) | A session is a browser identifier. Labels within a round may be correlated |
| Competition thresholds | Language Wars ranks a language after **5** first guesses. Ranks can filter to players with **3** completed rounds. [Wars](../api/language_wars.py) · [Leaderboard](../api/leaderboard.py) | The threshold was verified in an isolated QA database. Keep those rows out of audience claims |
| Duel limits | **5** preset Hindi lines, **4** hidden emotions, **1–12 s** PCM WAV, response advertises **7 days** expiry. `GET /api/duel/config` and [validators](../api/duel.py) | Setup only. Expiry is enforced on store access. No paid end-to-end verification and no comparison claim |

## Reproduce from the checkout

Installed test tools and the public endpoint checks were run without using provider secrets. For another local run, serve an isolated copy with a disposable state directory and no `.env`. Keep test guesses away from live counts.

```powershell
& '.venv/Scripts/python.exe' -m pytest -q
node --test tests/waveform.test.mjs
& '.venv/Scripts/ruff.exe' check .
$catalogue = Invoke-RestMethod -Uri 'http://127.0.0.1:8147/api/cases'
$catalogue | Group-Object -Property lang | Select-Object Name, Count
$reportFact = Invoke-RestMethod -Uri 'https://same-words-ten.vercel.app/api/report'
$reportFact | Select-Object guesses, players, traffic
```

Run this Python read-only inspection from the repo root. It prints aggregates and approved WAV properties without printing private case answers or settings.

```python
import json
import wave
from pathlib import Path

from pipeline.publish import release_files

data = Path("data")
approved, wavs = release_files(data / "cases.json", data / "audio")
print(len(approved), len(wavs))
raw = json.loads((data / "cases.json").read_text(encoding="utf-8"))
for entry in raw["cases"]:
    if not entry["approved"]:
        continue
    case_id = entry["case"]["id"]
    for letter, clip in sorted(entry["audio"].items()):
        if case_id in ("c02", "c11") or clip["wer"] != 0:
            with wave.open(str(data / "audio" / clip["file"]), "rb") as wav:
                duration = wav.getnframes() / wav.getframerate()
            print(case_id, entry["case"]["lang"], letter, duration, clip["wer"])
```

Retain [the public lab snapshot](../data/lab_snapshot.json) and [the Reader snapshot](../data/reader_snapshot.json) as the static references. The browser audit prints and screenshots belong to `video/evidence/`, and the private trial assets stay in their ignored audit area.

## Day 2 · The park bench

| Claim in the walkthrough | Check | Meaning |
| --- | --- | --- |
| 10 languages for this case | [Capture](02_demo/capture.cjs) asserts ten native options in the open audio menu and checks the English clue before and after the switch. | Applies to The park bench. Other cases can have fewer recordings. |
| 3 voices, one Gujarati line | The capture checks the statement against `/api/cases/c11` and each WAV against the approved local source. Run the WAV check above on `c11`. | A, B and C last 3.12, 2.96 and 2.72 seconds respectively. The player countdown rounds up. |
| 1 of 3 emotion matches and a solved case | The first local `POST /api/guess` response and the recorded `verdict.png` in the private `day2-film/film/assets/` folder. The comparison is visible at 01:14. | A single demonstration with chosen tags. The correct suspect and the number of emotion matches are separate outcomes. |
| Empty Hindi cards after returning | The final capture asserts the original sentence and clue with zero selected tags or portraits. | A completed Gujarati round stays on the score. The Hindi choices are still open. |
