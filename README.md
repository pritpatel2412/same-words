# SAME WORDS

Three suspects say the exact same sentence. Hear how they say it and decide who did it. Each guess also records how a listener perceived an AI-generated voice.

The first milestone is a blind listening test for Sarvam’s latest TTS model. Three listeners each label 30 clips across five deliveries, three sentences, and two voices. Their answers determine which deliveries are distinct enough for the game.

## Development setup

Use Python 3.11 and the packages in `requirements.txt`.

```sh
python -m venv .venv
python -m pip install -r requirements.txt
python -m ruff check .
python -m pytest -q
```

Activate `.venv` before installing packages. Copy `.env.example` to `.env` and fill in your Sarvam API key for live audio generation.
