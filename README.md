# SAME WORDS

Three suspects say the exact same sentence. Hear how they say it and decide who did it. Each guess also records how a listener perceived an AI-generated voice.

The first milestone is a blind listening test for Sarvam’s latest TTS model. Three listeners each label 30 clips across five deliveries, three sentences, and two voices. Their answers determine which deliveries are distinct enough for the game.

## Development setup

Use Python 3.11. Create a virtual environment with `python -m venv .venv` and activate it before installing packages.

```sh
python -m pip install -r requirements.txt
python -m ruff check .
python -m pytest -q
```

Copy `.env.example` to `.env` and fill in your Sarvam API key for live audio generation.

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
