# SAME WORDS product inventory

## Day 4 refresh · befec07

The [commit review and checks](04_engine/AUDIT.md) cover all 60 revisions. These updates supersede the earlier audit where they differ. The serverless environment and cache handling changed in `8fcb057`. Paid Duel completion still needs verification.

| Capability | What a player can do | Evidence | Status | Wow / 5 |
| --- | --- | --- | --- | --- |
| The offering | Hear two different takes of identical length, then compare a third | [Game](../web/game.js) · [Actual case](evidence/catalogue/c03-hi-IN.png) · [WAV measurements](04_engine/AUDIT.md) | WORKS | 5 |
| Lab pipeline | Follow the four stages that produce the recordings | [Lab](../web/lab.js) · [Text check](evidence/lab/02-pipeline-text-gate.png) · [Verification](evidence/lab/02-pipeline-verify.png) | WORKS | 4 |
| Completed English pilot | Compare emotion matches for five intended deliveries | [Scoring](../pipeline/trial.py) · [Data](../data/lab_snapshot.json) · [Measured diagram](evidence/day4/03-pilot.png) · [Public Lab](https://same-words-ten.vercel.app/lab) | WORKS | 5 |
| Dictated or scanned Duel line | Start a custom line that passes through Prism | [Duel UI](../web/duel.js) · [Document extraction](../api/doc_ai.py) · [Verification limits](04_engine/AUDIT.md) | PARTIAL | 4 |

## Original product audit

Audited checkout **87ebb28** on 2026-12-26 UTC. This inventory follows the code and running product. Older specs and plans describe intentions, including modes that never shipped.

## Scope and proof

Screenshot links in this inventory and the fact register open in the original local workspace. The private browser evidence directory is excluded from Git.

- Read the tracked tree, relevant ignored project notes and phase files, first-party sources and tests, configurations, generated case and trial data, and recent commits. Inspected binary assets through playback, image review, release hash checks, and metadata. Kept secrets, dependency internals, unrelated tool caches, and private tokens outside the audit record.
- Python **79 passed, 2 subtests passed**, browser-side waveform **2 passed**, Ruff **passed**. The tests ran before the app. The browser ran at **1920 × 1080** in fresh profiles against a credential-free copy of the current code, approved catalogue, and shipped WAVs. Product HTTP handlers and UI ran normally. The audit used disposable SQLite. The rows, scores, and rankings generated there prove behavior and are QA data.
- A separate public read-only check returned HTTP 200 on the English homepage and confirmed the catalogue has 24 rounds across 10 spoken languages. The Last Bus returned three content-based clip identifiers matching the approved local WAVs. The deployed report had six first guesses across four unclassified browser sessions at audit time. This sample is too small and its participants are unverified. See [FACTS.md](FACTS.md) for reproduction and display rules.
- WORKS means verified for the state named. PARTIAL means some states or dependencies were unverified or broken. BROKEN means a reproducible failure. The last column rates the potential on screen from 1 (supporting detail) to 5 (standalone moment). Only WORKS rows are eligible, with the scope and data limits shown below.

## Play

| Capability | What the player gets | Source and desktop proof | Status | Wow |
| --- | --- | --- | --- | --- |
| First visit and how to play | Witness clue, shared statement, framing and instructions | [HTML](../web/game.html) · [Default Hindi landing](evidence/walkthrough/01-first-visit-hindi.png) · [Help](evidence/walkthrough/05-how-to-play.png) | WORKS | 4 |
| Loading, retry and FAQ | See loading feedback, retry after catalogue or guess requests fail, and expand background information | [Game](../web/game.js) · [Loading](evidence/walkthrough/33-loading-paused-for-qa.png) · [Catalogue retry](evidence/walkthrough/35-case-retry-recovered.png) · [FAQ](evidence/walkthrough/36-game-faq-expanded.png) · [Guess retry](evidence/walkthrough/38-guess-retry-real-verdict.png) | WORKS | 2 |
| Case gallery and progress | Browse eight base mysteries in each of the two full spoken sets, see completed cases, and resume | [Game](../web/game.js) · [Gallery](evidence/walkthrough/07-case-picker.png) · [Completed marker](evidence/walkthrough/22-completed-case-marker.png) · [Next round](evidence/walkthrough/21-resume-next-case.png) | WORKS | 3 |
| Catalogue availability | Each approved round renders one shared statement and three playable voice controls | [Game API](../api/game.py) · [All 24 round captures](evidence/catalogue) | WORKS | 4 |
| Interface switching | Hindi UI with Hindi audio, Gujarati UI with Gujarati audio, or English instructions with Hindi audio by default | [Locale](../web/locale.js) · [Menu](evidence/walkthrough/02-interface-menu.png) · [Gujarati](evidence/walkthrough/03-gujarati-ui-and-voice.png) · [English](evidence/walkthrough/04-english-ui-hindi-voice.png) | WORKS | 3 |
| Foreign Ear | Change the spoken language and statement while keeping the clue and interface language. The bench has ten choices | [Locale](../web/locale.js) · [Picker](evidence/walkthrough/08-foreign-ear-picker.png) · [Tamil with English clues](evidence/walkthrough/09-tamil-voice-english-clues.png) | WORKS | 5 |
| Hear the same line as A, B, and C | Individual play/pause, sequential Play all, keyboard shortcuts, waveform scrubbing and Heard badges | [Playback](../web/playback.js) · Last Bus [A](evidence/walkthrough/13-listen-all-A.png) / [B](evidence/walkthrough/13-listen-all-B.png) / [C](evidence/walkthrough/13-listen-all-C.png) · [Seek](evidence/walkthrough/14-seek-and-replay.png) | WORKS | 5 |
| Listen, tag, and accuse | Tag a voice after starting playback, then choose a suspect. Prompts guide the missing steps | [Form](../web/game.js) · [Missing tags](evidence/walkthrough/11-validation-tag-first.png) · [Listen nudge](evidence/walkthrough/12-first-listen-nudge.png) · [Missing portrait](evidence/walkthrough/15-validation-select-portrait.png) · [Ready](evidence/walkthrough/16-ready-to-accuse.png) | WORKS | 4 |
| Verdict and replay | See the chosen and scripted culprit, hear the clips again, compare heard and intended emotions, and reopen a saved verdict | [Verdict API](../api/game.py) · [Panel](../web/panels.js) · [Solved](evidence/walkthrough/17-solved-verdict.png) · [Missed](evidence/walkthrough/17b-missed-verdict-negative-qa.png) · [Replay](evidence/walkthrough/20-verdict-replay.png) · [Saved](evidence/walkthrough/23-reopen-saved-verdict.png) | WORKS | 5 |
| Per-case proof in reveal | Inspect Prism scores and four acoustic measures when metadata is present | [Proof UI](../web/proof.js) · [Text gate](evidence/walkthrough/18-verdict-text-gate.png) · [Audio diff](evidence/walkthrough/19-verdict-audio-comparison.png) · [Neon public catalogue adapter](../pipeline/publish.py) | PARTIAL | 4 |
| Scorecard and friend challenge | A server-calculated personal score, downloadable PNG, and copyable link opening the same case IDs and UI language in a fresh browser | [Client](../web/challenge.js) · [Score API](../api/score.py) · [Before completing a case](evidence/walkthrough/06-score-before-playing.png) · [Card](evidence/walkthrough/25-scorecard.png) · [Copy](evidence/walkthrough/26-copied-invitation.png) · [Recipient view](evidence/walkthrough/27-fresh-friend-challenge.png) | WORKS | 4 |
| Native delivery via OS share sheet | On supported devices sends the challenge payload through the native sheet | [Share fallback and OS branch](../web/challenge.js) · [Clipboard path verified](evidence/walkthrough/26-copied-invitation.png) | PARTIAL | 2 |

All 24 case pages rendered with the expected locale and shared statement. Each of 72 voice URLs returned a WAV and the browser enabled the corresponding seek control. The main walk-through submitted real browser actions locally, including a deliberate wrong answer to verify the missed state. It did not submit a verdict for every permutation of language, suspect, and emotion tags.

## Report, rankings, and competition

| Capability | What the player gets | Source and desktop proof | Status | Wow |
| --- | --- | --- | --- | --- |
| Perception report | Intended-vs-heard matrix with per-row sample sizes, descriptive 95% Wilson intervals, low-sample labels, and inspectable cells | [Statistics](../api/statistics.py) · [Empty](evidence/walkthrough/report-initial.png) · [Populated QA](evidence/walkthrough/28-report-populated-local-qa.png) · [Cell detail](evidence/walkthrough/29-confusion-matrix-cell.png) | WORKS | 4 |
| Filters and exports | Drill into language or voice and download CSV or JSON for the filtered data | [Client](../web/report.js) · [Language](evidence/walkthrough/30-report-language-filter.png) · [Voice](evidence/walkthrough/31-report-speaker-filter.png) · [Exports](evidence/walkthrough/32-report-filtered-export-controls.png) | WORKS | 3 |
| Global Ranks | Session-based codenames, leaderboard, five sort modes and three-round eligibility filter | [Leaderboard](../api/leaderboard.py) · [Empty](evidence/secondary/ranks-01-empty.png) · [Populated QA](evidence/secondary/ranks-03-local-test-row.png) · [Filter](evidence/secondary/ranks-05-minimum-three.png) · [Sort states](evidence/secondary) | WORKS | 3 |
| Reroll with existing game history | Generate a fresh codename | [Leaderboard](../api/leaderboard.py) · [After a round](evidence/secondary/ranks-06-reroll-after-first-round.png) | WORKS | 2 |
| Reroll on a fresh SQLite database | Same control before ever playing | [Leaderboard](../api/leaderboard.py) · [Reproduction](evidence/secondary/ranks-02-reroll-before-first-round.png) | BROKEN | 1 |
| Language Wars | Play the same park-bench mystery for one of ten language teams. See solve-rate and most-played sorts, with a five-first-guess threshold for ranking | [Standings](../api/language_wars.py) · [Solve rate](evidence/lab/10-wars-solve-rate.png) · [Most played](evidence/lab/11-wars-most-played.png) · [Methodology](evidence/lab/12-wars-methodology.png) · [Threshold QA](evidence/lab/20-local-qa-wars-ranked.png) · [Destination captures](evidence/lab) | WORKS | 4 |
| Traffic classification | Aggregate browser-like, automation-hint and unclassified counts, plus optional coarse country in the Postgres path | [Heuristic](../api/traffic.py) · [Storage](../api/database.py) · [Report aggregate](evidence/walkthrough/28-report-populated-local-qa.png) | PARTIAL | 1 |

No captured QA aggregate represents the audience. Browser sessions are not unique people, and traffic signals do not verify who is human.

## Lab, Duel, and private validation

| Capability | What the player gets | Source and desktop proof | Status | Wow |
| --- | --- | --- | --- | --- |
| Lab pipeline views | See how cases are drafted, screened, voiced and checked, with the catalogue's Verification totals | [Lab API](../api/lab.py) · [Lab entry](evidence/lab/01-lab-home.png) · [Verify](evidence/lab/02-pipeline-verify.png) · [All four stage views](evidence/lab) | WORKS | 4 |
| Prism calibration explorer | Inspect real sentences, scores, and pass or reject outcomes for a curated set | [Gate](../pipeline/gate.py) · [Stored examples](../data/prism_examples.json) · [Chart](evidence/lab/03-calibration-idle.png) · [Point detail](evidence/lab/03-calibration-dot-01.png) | WORKS | 4 |
| Acoustic medians | Compare duration, pause ratio, loudness, median pitch and pitch range by intended emotion | [Extraction](../pipeline/acoustics.py) · [Charts](evidence/lab/04-acoustics-duration.png) · [Pitch range](evidence/lab/04-acoustics-pitch-range.png) | WORKS | 3 |
| Reader control | See a stored transcript-only model run against a random baseline and first listens on the same rounds if available | [Scoring](../api/reader.py) · [Source result](../data/reader_snapshot.json) · [Historical snapshot](evidence/lab/05-reader-and-validation.png) · [Populated QA](evidence/lab/22-local-qa-reader-populated.png) | WORKS | 4 |
| Pilot summary at the original audit | See the first listener's historical result. Use the Day 4 refresh for current counts. | [Trial logic](../pipeline/trial.py) · [Original validation view](evidence/lab/05-reader-and-validation.png) | WORKS | 3 |
| Cue A/B first vote and reveal | Compare an original and an edited WAV blind, submit one vote, learn which was edited | [API](../api/cues.py) · [Playback](evidence/lab/07-cue-playing-a.png) · [Vote reveal](evidence/lab/08-cue-local-reveal.png) | PARTIAL | 4 |
| Cue progression and gain claim | Move to another pair and hear an advertised boost | [UI](../web/cues.js) · [Next repeats](evidence/lab/09-cue-next-repeats-pair.png) · [Gain code](../api/cues.py) | BROKEN | 4 |
| Duel setup | See neutral lines, choose a hidden emotion, and see mic/consent and missing-audio feedback | [Duel UI](../web/duel.js) · [Setup](evidence/secondary/duel-01-setup.png) · [Selection](evidence/secondary/duel-02-selected.png) · [Required audio](evidence/secondary/duel-03-recording-required.png) · [Mic unavailable](evidence/secondary/duel-04-microphone-unavailable.png) | WORKS | 3 |
| Duel creation and blind vote | Consenting player records one line, Saaras checks it, Bulbul pairs it, and a friend tags both clips and identifies the human | [Create/vote/delete](../api/duel.py) · [Store](../api/duel_store.py) · [Expired link](evidence/secondary/duel-05-expired.png) · [Tests](../tests/test_duel.py) | PARTIAL | 5 |
| Private kill test | Assigned listeners can play the current sample, choose a label, or resume/see completion | [Private API](../api/killtest.py) · [Gate](evidence/secondary/killtest-01-link-required.png) · [Guarded evidence](../data/killtest/launch-audit-secondary/private-trial) | PARTIAL | 2 |
| Planned modes | Stress, Mask, Document AI case intake and Dictate narration appear in planning, with no playable routes in this checkout | [Current routes](../api/main.py) · [Planned roadmap](evidence/lab/06-roadmap.png) | PARTIAL | 1 |

The trial link, ready/selected/playing and completed states were browser-verified with existing private data. The audit did not submit new labels to that trial. Duel recordings, successful paid synthesis, valid-link voting, deletion in the live app and real-time expiry were not browser-verified. The tests replace synthesis, and the credential-free audit cannot establish that a real mic recording completes this loop.

## Route coverage and blockers

- All six navigation destinations were opened. The [supporting routes](evidence/routes) include /health, /robots.txt, /sitemap.xml, /llms.txt, /openapi.json, /docs, and /redoc, plus missing-case, missing-audio, unknown-route and malformed-filter responses. FastAPI doc shells returned 200. Third-party docs bundles were blocked in the isolated browser, so interactive API docs are outside verified UI coverage. Asset and JSON payloads are checked through the browser flows and tests.
- **Fresh SQLite Ranks and Report.** Rerolling before a guess creates a database with only the handle table. A subsequent leaderboard request returns 500, and Report reads the same missing guess table. Reproduced with a separate empty database. The populated flow works. [Leaderboard source](../api/leaderboard.py) · [Report source](../api/statistics.py)
- **Cue rotation and playback.** With fixed session and no case filter the same pair is returned every time. Switching A to B can leave both play indicators on. In the three selected neutral source recordings the RMS deltas for the nominal +4 dB edit were about −0.63, +0.01, and −0.63 dB. It is unsafe to present the gain label or the cue workflow in a film. [Cue source](../api/cues.py) · [Playback indicators](evidence/lab/07-cue-a-to-b-switch.png)
- **Lab failure feedback.** An injected 503 left the pipeline region blank while Reader and cues displayed feedback. The [fault-injection frames](evidence/lab/90-injected-lab-error.png) are test artifacts. [Client](../web/lab.js)
- **Deploy parity.** The Neon publisher strips per-case Prism and acoustic metadata, so the local reveal proof tabs do not establish a live feature. Use the working verdict header and Heard/Intended table for Day 1. The checked Dockerfile and game archive omit the file that Duel reads on import. Duel adapters also read provider settings from .env, so process-env-only hosting has a separate configuration risk. These are source/config findings. No paid Duel path or Docker rebuild was attempted. [Publisher](../pipeline/publish.py) · [Dockerfile](../Dockerfile) · [File settings](../pipeline/config.py)
- The earlier demo narration has placeholders for audience counts and claims stronger language neutrality than the classifier measures. Its mixer targets a different loudness. Use fresh, sourced copy and the new brief's mix target. [Old script](../demo/voiceover.json) · [Old mixer](../demo/mix.py)

## Strongest moments

1. **The Last Bus in one listening beat.** Keep the same line visible as A, B, and C play. An ordinary sentence becomes the puzzle.
2. **The verdict has two answers.** The real dialog reveals the culprit and compares the player's labels with the intended performances, including mismatches.
3. **Change the audio and keep the clue.** On the park-bench case, the same mystery survives a switch from Hindi to Tamil with English instructions in place. Save it for Day 2 so it gets room to land.

Day 1 is scoped to the first two moments and a brief hand-off to play. [Day 1 launch plan](01_launch/PLAN.md)
