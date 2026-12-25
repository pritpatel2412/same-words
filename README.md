# SAME WORDS

**Can you hear fear in a language you don’t speak?** A witness describes the culprit’s voice. All three suspects give the same statement. Listen, tag each emotion and pick a suspect.

[Play in Hindi](https://same-words-ten.vercel.app/) · [ગુજરાતીમાં રમો](https://same-words-ten.vercel.app/?ui=gu) · [English clues](https://same-words-ten.vercel.app/?ui=en) · [Listener report](https://same-words-ten.vercel.app/report)

![Three silhouetted suspects behind violet glass. Can you hear fear?](web/social.jpg)

## Try it with a friend

- Choose Hindi or Gujarati for a full set of eight mysteries in that language. English mode gives you English instructions and Hindi voices by default.
- The park bench case also has Bengali, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu recordings. The audio selector changes only the shared statement and the voices. Try listening without understanding the words.
- Use Play all or keys 1, 2 and 3. Tag the emotion in every recording, select a portrait and submit your verdict.
- After the reveal, share your score to invite someone to the same rounds. The challenge link contains the round IDs and interface language. Your answers and session ID stay private.

## What we measure

One round contributes a choice of suspect and three emotion labels. The report aggregates anonymous first guesses by session and round. It includes sample sizes and descriptive 95% Wilson intervals. Review-mode guesses are excluded.

A browser session approximates a player. Someone can return in a new session, and labels from one round may be correlated. Small counts are early signals. This game measures perception of scripted performances. A voice cannot establish deception or guilt in real life.

## How it works

| Component | Purpose |
| --- | --- |
| Sarvam 105B | Draft Hindi scenarios and factual lines |
| Sarvam Prism | Check for emotional cues in the words |
| Sarvam Translate | Translate the shared line once per spoken language |
| Sarvam’s latest TTS model | Perform the same words with different deliveries |
| Saaras | Transcribe each recording and check how closely the words match |
| Token Factory | Run Gemma 4 on identical transcripts as a control for the eight Hindi mysteries |
| Python, FastAPI and Postgres | Rotate speakers, enforce gates, store first guesses and calculate results |

## Run from source

Use Python 3.11. Create a virtual environment with `python -m venv .venv`, activate it and run the offline checks.

```sh
python -m pip install -r requirements.txt
python -m ruff check .
python -m pytest -q
```

With Node 22.7 or later, run `node --test tests/waveform.test.mjs` to check the client waveform logic. The browser app has no Node build step.

The [live game](https://same-words-ten.vercel.app/) needs no credentials. A fresh clone has no private answer key or generated WAVs. To generate your own catalogue, copy `.env.example` to `.env`, use the SDK version in your Sarvam onboarding guide and configure your authorized `SARVAM_API_KEY` and `SARVAM_TTS_MODEL`. The following preparation commands make paid calls on cache misses.

```sh
python -m pipeline.prepare_cases prepare
python -m pipeline.prepare_cases calibrate
python -m pipeline.build
python -m pipeline.languages --case c01
```

Use `python -m pipeline.languages --case c02 --languages gu-IN` for the remaining Gujarati rounds, changing the source ID through `c08`. The live collection contains 24 rounds across eight mysteries and 72 recordings. Generated case text may differ in a new build.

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

Run `python -m pipeline.reader` after approving the Hindi catalogue. Each Token Factory request contains only the shared statement under three suspect labels. Python checks the returned letter against the stored answer and exports aggregate results to `data/reader_snapshot.json`. The [lab](https://same-words-ten.vercel.app/lab#reader-card) compares the measured score with live first guesses on the same rounds and a one-in-three random baseline.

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
