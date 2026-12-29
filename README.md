# SAME WORDS

**Can you hear fear in a language you don’t speak?** A witness describes the culprit’s voice. All three suspects give the same statement. Listen, tag each emotion and pick a suspect.

[Play in Hindi](https://same-words-ten.vercel.app/) · [ગુજરાતીમાં રમો](https://same-words-ten.vercel.app/?ui=gu) · [English clues](https://same-words-ten.vercel.app/?ui=en) · [Human vs. AI Duel](https://same-words-ten.vercel.app/duel) · [Language Wars](https://same-words-ten.vercel.app/language-wars) · [Leaderboard](https://same-words-ten.vercel.app/ranks) · [Perception report](https://same-words-ten.vercel.app/report) · [Audio lab](https://same-words-ten.vercel.app/lab)

![Three silhouetted suspects behind violet glass. Can you hear fear?](web/social.jpg)

## Live experiences

| Route | What it does |
| --- | --- |
| [`/`](https://same-words-ten.vercel.app/) | Three-suspect voice mystery: listen, tag all three emotions, pick the culprit and share a spoiler-free challenge link |
| [`/duel`](https://same-words-ten.vercel.app/duel) | **Human vs. AI blind duel** · Record a neutral line with a secret emotion, pair it with Bulbul TTS, and let a friend vote blind. Reopen the duel on the creating browser to see private totals or delete both recordings. |
| [`/language-wars`](https://same-words-ten.vercel.app/language-wars) | First-guess solve rates for the park bench mystery across all 10 spoken Indian languages |
| [`/ranks`](https://same-words-ten.vercel.app/ranks) | Global leaderboard with anonymous generated codenames and streak/ear tiers |
| [`/report`](https://same-words-ten.vercel.app/report) | Intended-vs-heard emotion confusion matrix with 95% Wilson confidence intervals and CSV/JSON export |
| [`/lab`](https://same-words-ten.vercel.app/lab) | Audio evaluation harness: Prism calibration scatter plot, acoustic medians, single-cue A/B tests ([`#cues`](https://same-words-ten.vercel.app/lab#cues)), validation benchmark, and Token Factory transcript control ([`#reader-card`](https://same-words-ten.vercel.app/lab#reader-card)) |

## 10 working Indian languages

24 approved rounds and 72 verified WAV clips across 10 spoken Indian languages (UI clues available in Hindi, Gujarati, and English):

| Language | Code | Approved rounds | Clips |
| --- | --- | --- | --- |
| Hindi | `hi-IN` | 8 | 24 |
| Gujarati | `gu-IN` | 8 | 24 |
| Bengali | `bn-IN` | 1 | 3 |
| Kannada | `kn-IN` | 1 | 3 |
| Malayalam | `ml-IN` | 1 | 3 |
| Marathi | `mr-IN` | 1 | 3 |
| Odia | `od-IN` | 1 | 3 |
| Punjabi | `pa-IN` | 1 | 3 |
| Tamil | `ta-IN` | 1 | 3 |
| Telugu | `te-IN` | 1 | 3 |

## Current verified evidence

- **Prism neutrality calibration:** 10/10 neutral lines passed and 10/10 emotional lines rejected (threshold: ≤30% max non-neutral; highest approved case score: 3.1%).
- **Saaras round-trip word check:** 68/72 approved clips at 0% word error rate (gate limit: ≤0.25).
- **Completed human validation test (3/3 listeners, 90/90 blind labels):** **37/90 (41.1%)** overall vs. 20% chance (`afraid` 10/18 · 55.6%, `angry` 10/18 · 55.6%, `happy` 7/18 · 38.9%, `neutral` 6/18 · 33.3%, `sad` 4/18 · 22.2%). This fell below the 60% target. In the separate [December 29 Reader snapshot](video/05_finale/evidence.json), 5 of 7 tags for intended `sad` clips were `neutral`. That small sample is an early signal.

## Try it with a friend

- Choose Hindi or Gujarati for a full set of eight mysteries in that language. English mode gives you English instructions and Hindi voices by default.
- The park bench case also has Bengali, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu recordings. The audio selector changes only the shared statement and the voices. Try listening without understanding the words.
- Use Play all or keys 1, 2 and 3. Tag the emotion in every recording, select a portrait and submit your verdict.
- After the reveal, share your score to invite someone to the same rounds. The challenge link contains the round IDs and interface language. Your answers and session ID stay private.

## What we measure

One round contributes a choice of suspect and three emotion labels. The report aggregates anonymous first guesses by session and round. It includes sample sizes and descriptive 95% Wilson intervals. Review-mode guesses are excluded.

A browser session approximates a player. Someone can return in a new session, and labels from one round may be correlated. Small counts are early signals. This game measures perception of scripted performances. A voice cannot establish deception or guilt in real life.

## How it works (8 Sarvam products)

| Sarvam product | Source | Purpose |
| --- | --- | --- |
| Sarvam 105B | [`pipeline/case_services.py`](pipeline/case_services.py) | Draft Hindi scenarios and factual lines (`sarvam-105b`) |
| Sarvam Prism | [`pipeline/case_services.py`](pipeline/case_services.py), [`pipeline/gate.py`](pipeline/gate.py) | Check for emotional cues in the words (`sarvam-prism`, ≤30% cap) |
| Sarvam Translate | [`pipeline/languages.py`](pipeline/languages.py) | Translate the shared line once per spoken language (`sarvam-translate:v1`) |
| Bulbul TTS (latest model) | [`pipeline/render.py`](pipeline/render.py), [`api/duel.py`](api/duel.py) | Perform the same words with different deliveries and blind duels |
| Saaras | [`pipeline/verify.py`](pipeline/verify.py), [`api/duel.py`](api/duel.py) | Transcribe recordings and check word error rate (`saaras:v4`) |
| Token Factory | [`pipeline/reader.py`](pipeline/reader.py) | Run `gemma4` on identical Hindi transcripts as a text-only control shown on `/lab#reader-card` |
| Dictate | [`api/dictate.py`](api/dictate.py) | Let players dictate a custom neutral Hindi line on `/duel`, cleaned by Dictate and gated by Prism |
| Document AI | [`api/doc_ai.py`](api/doc_ai.py) | Scan a photographed/PDF note on `/duel`, extract reading-order text, and gate neutrality with Prism |
| Python, FastAPI and Postgres | [`api/`](api/) | Rotate speakers, enforce gates, store first guesses and calculate results |

## Run from source

Use Python 3.11. Create a virtual environment with `python -m venv .venv`, activate it and run the offline checks.

```sh
python -m pip install -r requirements.txt
python -m ruff check .
python -m pytest -q
```

With Node 22.7 or later, run `node --test tests/waveform.test.mjs` to check the client waveform logic. The browser app has no Node build step.

The [live game](https://same-words-ten.vercel.app/) needs no credentials. A fresh clone has no private answer key or generated WAVs. Run `python -m uvicorn api.main:app` and open [the local game](http://127.0.0.1:8000/?ui=en). From the empty screen, open the saved text-only test locally or choose **Play online** for the hosted recordings. Local first guesses start at zero.

To generate your own catalogue, copy `.env.example` to `.env`, use the SDK version in your Sarvam onboarding guide and configure your authorized `SARVAM_API_KEY` and `SARVAM_TTS_MODEL`. The following preparation commands make paid calls on cache misses.

```sh
python -m pipeline.prepare_cases prepare
python -m pipeline.prepare_cases calibrate
python -m pipeline.build
python -m pipeline.languages --case c01
```

Use `python -m pipeline.languages --case c02 --languages gu-IN` for the remaining Gujarati rounds, changing the source ID through `c08`. The live collection contains 24 rounds across eight mysteries and 72 recordings. Generated case text may differ in a new build.

### Reading a Duel result

**Listening to a friend's duel**

Play each clip to the end to unlock its emotion tags. Pause and resume as needed. After both clips finish, pick the human voice and lock in your verdict. If the connection drops, retry in the same tab. The reveal shows the first vote the server saved, even if your choices changed before the retry.

**Reading the results**

Open **Your duels on this browser** on the device that created the link. Each performance gets a match when its listener picks the intended emotion. Both voices can match on one ballot. The separate human-identification count measures whether the listener picked the human clip. Each count uses the first vote per browser session for that duel. Playback completion is checked in the browser. It cannot verify who listened or whether sound was audible.

The creator's preview does not cast a vote. The link itself contains only a duel ID. The browser keeps the private results and deletion token in local storage. Clearing site data loses those controls. **Delete my duel** removes both clips and votes. Duels expire after seven days.

## Review and deploy

For local listening review, run the following in PowerShell.

```powershell
$env:SAME_WORDS_REVIEW = '1'
python -m uvicorn api.main:app --host 127.0.0.1 --port 8001
```

Open [the review build](http://127.0.0.1:8001). Check each case and listen to every clip, then approve the exact IDs you reviewed with `python -m pipeline.approve_cases c01`. Review mode uses a separate SQLite database. Keep it off in production.

- **Vercel and Neon** — Set the same pooled Postgres `DATABASE_URL` in your local `.env` and the server’s private production environment. Run `python -m pipeline.publish` to verify a transaction and roll it back, then `python -m pipeline.publish --apply` to publish the approved catalogue and hash-checked audio. Deploy the FastAPI app from Git. Live playback never needs a Sarvam key.
- **Local or Docker** — Leave `DATABASE_URL` empty for local SQLite. Run `python -m pipeline.package_game` before building the private Docker image. Mount persistent storage at `/var/lib/same-words` for guesses.

Never commit `.env`, recordings, private catalogues or deployment archives.

## Reproduce The Reader control

Run `python -m pipeline.reader` after approving the Hindi catalogue. Each Token Factory request contains only the shared statement under three suspect labels. Python checks the returned letter against the stored answer and exports aggregate results to `data/reader_snapshot.json`.

The [Lab](https://same-words-ten.vercel.app/lab#reader-card) shows one text prediction per case alongside the one-in-three chance baseline. The listening score counts the first guess per session and case, so popular cases carry more weight. The Lab and [filtered report](https://same-words-ten.vercel.app/report?cohort=reader) show how many distinct cases have at least one guess. Equal guess counts can still cover different cases.

## Run the listening test

With preview access, install the SDK version in your Sarvam onboarding guide and set `SARVAM_TTS_MODEL` in `.env` to the model ID it provides. Prepare the trial and start the local server in your first terminal.

```sh
python -m pipeline.killtest prepare
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

If you are explicitly testing the public Flash backend, run `python -m pipeline.killtest prepare --backend flash` instead. Flash trials test five experimental pace, pitch, and loudness settings.

In another terminal, run `python -m pipeline.killtest links`. Give each of the three listeners a different link and have them label all 30 clips independently on the machine running the server. Each link resumes its own session. The page shows each listener one clip at a time without revealing the intended delivery.

Run `python -m pipeline.killtest report` to print overall and per-delivery accuracy from `data/killtest_report.json`. The decision stays pending until all three listeners have finished. At 60% overall accuracy, continue with all five deliveries. Below 60%, keep deliveries that reach 60% individually and reconsider the game if fewer than three qualify.

Generated speech, trial data, and credentials stay local.
