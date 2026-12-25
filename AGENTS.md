# Project: SAME WORDS
Deduction game: suspects say identical words; only the voice differs. Every guess is a perception label for Bulbul TTS.

## Always
- Visuals follow `DESIGN.md` exactly; never edit it.
- Read `docs/SPEC.md` and the current `phases/` file before acting. Phase file wins over the spec.
- Python owns logic (choice of culprit, rotation, scoring, stats, gating). Models only generate or classify.
- Verify every Sarvam call against current docs (docs.sarvam.ai; MCP search: https://docs.sarvam.ai/_mcp/server). Never guess parameters.
- Keys from `.env` only. Never print, commit or ship to the browser.
- Never invent results, player counts or quotes.
- Scope = Must items of the current phase. Ask before adding dependencies.

## Stack
Python 3.11, FastAPI, pytest, ruff, librosa, sarvamai>=0.1.43. Web: plain HTML/CSS/JS served by FastAPI. DB: SQLite locally, Postgres if `DATABASE_URL` set.
