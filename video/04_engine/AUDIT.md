# Day 4 · Release evidence

**Reviewed against main at `befec07`**

Checked all 60 reachable commits, including 12 after the [Day 2 film](../02_demo/REVIEW.md). The local and remote main tips matched at review. Reproduce with `git log --reverse --format="%h %s" --name-only befec07` and `git diff --stat 3845c74..befec07`.

## What changed

| History | User-visible effect | Decision for Day 4 |
| --- | --- | --- |
| 1–13 · `5ad9321` to `11d01c5` | Blind labeling, Hindi case generation, text checks, speech verification, reviewed deployment assets | Trace one approved line through this code. |
| 14–25 · `bde085e` to `243fb46` | Scenes, waveform playback, translations, matching locale controls, persisted first guesses, reports, challenges and sharing | Use The offering with English controls and Hindi speech. |
| 26–43 · `3e36288` to `87ebb28` | Lab, rankings, Language Wars, Reader, performance work, acoustics, comparisons, Duel and language discovery | Show the working Lab stages. Keep the Reader comparison for the finale. |
| 44–48 · `e342d52` to `3845c74` | First two films, release evidence, creator access to Duel results and deletion | No repeated pitch, switch-language sequence or badge reveal. |
| `8fcb057` · `06f05e5` | Serverless environment and temporary cache fix. Duel can accept a dictated line for a text check. | PARTIAL · Setup visible. No paid recording submitted. |
| `6b77b81` · `aabec8e` · `7f9c21a` | Document AI extracts a line from a note for the same check. Documentation lists eight products. | PARTIAL · Scan control visible. No personal note uploaded. |
| `60524d8` · `def1ee0` | Three share formats and a hanging Voice Detective badge | PARTIAL · Source reviewed in [score art](../../web/score-art.js). Recheck actual exports before a later film. |
| `9019d72` | Duel waits for both clips and restores the saved result after a retry | PARTIAL · Mocked browser checks passed at 360 and 1280 px. Leave the real voting flow out. |
| `1e78ddc` · `e9f772e` | Eight-product map, discoverability metadata, read caching and report copy control | WORKS · Verified the map and visible report control. No claim about clipboard success or latency. |
| `7a04b06` · `befec07` | Completed English listening pilot in the Lab and five comparison rows on Report | WORKS · Use the fixed pilot. Live guesses are a different task and population. |

## What we checked

- Passed 88 Python tests and 2 subtests, Ruff, 2 waveform tests and both mocked Duel viewport runs. TestClient emitted a deprecation warning.
- Read-only desktop Playwright checked [The offering](https://same-words-ten.vercel.app/?play=c03&ui=en), [Lab](https://same-words-ten.vercel.app/lab), [Report](https://same-words-ten.vercel.app/report) and [Duel](https://same-words-ten.vercel.app/duel). All returned HTTP 200. Played A, B and C through completion, opened all four Lab stages and checked the pilot, report rows and Duel entry controls. No vote or new listener label was added.
- The three deployed WAVs matched the local approved clips by SHA-256. The pre-guess response hid the answer. [Earlier case screenshot](../evidence/catalogue/c03-hi-IN.png) and [audit stills](../evidence/day4/) support planning. Record the current app afresh for production.
- [Publishing code](../../pipeline/publish.py) strips per-case analysis fields. The film's measured charts are editorial diagrams. Never present them as native, publicly available reveal tabs.
- Only four Sarvam services are involved in this Hindi path. Translate supports other languages, Token Factory powers Reader, and Dictate and Document AI serve separate Duel input paths.

## Facts for the edit

| Claim | Reproduction and limit |
| --- | --- |
| **Three voices, six Hindi words** | Filter local `data/cases.json` to the approved `case.id == "c03"`. Split `case.sentence` on spaces. A, B and C match the source “प्लेट मूर्ति के सामने रखी थी।” The English gloss is editorial. [Preparation](../../pipeline/prepare_cases.py) and [assignment](../../pipeline/cases.py) separate the draft from the game rules. The witness clue follows the assigned culprit's delivery. |
| **2.56 s, 2.56 s, 2.72 s** | Read `audio.{A,B,C}.file` from the same entry and divide the WAV frame count by its sample rate. A and B each have 56,448 samples and C has 59,976 at 22,050 Hz. [Style source](frames.cjs) plots 100 peak bins per take on one amplitude scale. Waveform height is amplitude. |
| **94.7%, 1.7%, 1.4%, 1.1%, 1.1%** | Round the same case's `prism` scores to one decimal percent in neutral, happy, sad, afraid, angry order. [Gate](../../pipeline/gate.py) rejects when the largest non-neutral score exceeds 30%. It also checks that the three input texts match and that one role fits the clue. [Draft order](../../pipeline/prepare_cases.py) scores the text, constructs the roles and then validates the case. |
| **3/3 in the case, 68/72 overall** | Compare saved transcripts with the input. Check `pipeline.wer_exact` and `pipeline.wer_checked` in the [Lab snapshot](../../data/lab_snapshot.json). [Saaras verification](../../pipeline/verify.py) checks words after normalization. Four other clips had nonzero error. |
| **9.8, 16.4, 24.2 semitones** | Read `audio.{A,B,C}.features.pitch_range_semitones`. [Measurement](../../pipeline/acoustics.py) uses the ratio of highest to lowest voiced pitch. The saved intended deliveries are A neutral, B afraid, C angry. Pitch span alone cannot identify an emotion. Both speaker and delivery change. |
| **37/90 English labels** | [Lab snapshot](../../data/lab_snapshot.json) → `killtest`. Three completed listeners × 30 trials. [Scoring](../../pipeline/trial.py) counts labels equal to intended delivery. The five counts are 6, 7, 4, 10, 10, each out of 18. Recounted against the existing local records without writing votes. The 41.1% result was below the internal 60% target and returned `replan`. It measures a small English pilot. Never treat this as the solve rate, a live audience count or a result for the featured Hindi case. |

For the static review, use the already installed Playwright module and Chrome with `node video/04_engine/frames.cjs` from the repository root. Supply `PW_MODULE` if Playwright is outside normal resolution. This uses the earlier local case screenshot and approved audio archive. It requires no API access.
