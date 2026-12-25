# CODEX SPRINT: SAME WORDS (live rules, 25 Dec)

Put this file in the repo root and tell Codex: `Read CODEX_SPRINT.md and execute it.`

---

## Role
You are lead engineer. Phase 1 is reported done: verify it, don't trust it. Goal: a winning project, not a points farm. Judges' review is 90% of the final score.

## Read first
`AGENTS.md`, `DESIGN.md`, `.agents/rules/*`, `.agents/skills/*/SKILL.md`, `docs/*`, `phases/*`.
This file overrides them on scope, schedule, tracks and scoring.
Then report in under 15 lines: what really works (run it), kill-test result, blockers. Continue without waiting unless the kill test failed or is missing.

## Product hook
"Three suspects. Same words. Only the voice tells. Can you out-act the AI?"

## MUST (in this order)
1. **Core game** live on a public link: listen, tag, accuse, reveal (Hindi).
2. **Human vs Bulbul duel:** the player records the same sentence with a secret emotion; a friend opens a link and guesses both the human clip and the Bulbul clip. Saaras checks the words match. Report: who acts more recognisably, human or AI, with n.
3. **Same crime, 10 languages:** Sarvam Translate + Bulbul. A "foreign ear" mode: solve it in a language you don't speak. A language is listed only after its full flow works and audio passes the Saaras check.
4. **Perception report** page: confusion matrix, n, Wilson interval.
5. README with setup, 90 s demo video.

## SHOULD (each must be a real, visible feature)
6. **The Reader:** a Token Factory model sees only the transcript and guesses the culprit. Show "Listeners X% vs Reader Y%". State plainly that the words are identical, so reading alone is chance by design.
7. **Bring your own crime:** photograph a written sentence, Document AI extracts it, it passes the Prism gate and becomes a case.
8. **Say why:** the player dictates their reasoning (Dictate).

## WON'T
Voice cloning, accounts, Voice Agents, Cowork. No dummy API calls to claim a product.

Target products: 105B, Prism, Bulbul, Saaras, Translate, Token Factory, Document AI, Dictate.

## Rules
- Python owns logic; models only generate or classify.
- Verify every API against current Sarvam docs. Never invent parameters.
- Recordings: explicit consent, no names, delete button, auto-delete after the hackathon, never used for cloning, never committed.
- Keys in env only; rate-limit all paid endpoints; cache paid calls.
- Commit and push after every working slice, at least once every day 25-29. No empty or backdated commits.
- Tests for scoring, stats, answer leaks, consent and deletion.
- UI follows DESIGN.md exactly. Test on a 360px screen.
- Beta Testers access arrives by email. When I paste the docs, add it behind the render adapter. Until then, submit plan = Open Initiative.

## Schedule
| When | Ship |
|---|---|
| 25 tonight | Core game deployed (Building), 3+ languages only if working |
| 26 | Duel, report, 10 languages, README, first demo video (Shipped) |
| 27 | Reader, Document AI, 20+ players, fix what they hit |
| 28 | Dictate, polish, real findings, final video |
| 29 | Freeze, fresh-clone test, final update |

## After each slice, print
DONE / PROOF / NEXT / UPDATE CARD (repo, live link, products really used, languages working) / one post draft containing only things that are true now.

---

## Points plan

| Item | Rule | Our target |
|---|---|---|
| Progress | 10 / 30 / 50 | 50 |
| Products | 10 x first 3, then 5 | 8 = 55 |
| Streak | 5/day + 15 for all 5 | 40 |
| Languages | 2 each, max 10 | 20 |
| Live link, demo, README | 10 + 10 + 5 | 25 |
| Feedback form | once | 10 |
| Posts | 4 each, max 5/day | up to 100 over 5 days |
| Project score | judged 0-50 | earn it |

Tonight about 111, tomorrow about 210, end about 300 plus project score. These assume everything ships and is approved. Others will keep climbing.

## Posts for today
Tag @SarvamAI @SarvamForDevs, add #SarvamYearEndHackathon. Post each only once it is true. Spread them out.

1. **X:** Three suspects. The exact same sentence. Only one is guilty, and you can't read your way to the answer. Building SAME WORDS for the Sarvam hackathon.
2. **LinkedIn:** I'm testing something odd: can you catch a liar when every suspect says identical words? The only clue is the voice, generated with Bulbul. Every guess also shows whether listeners heard the intended emotion. Building it this week.
3. **X (attach 3 real clips):** Same words, three deliveries. Which one sounds afraid? Reply A, B or C.
4. **X (after the kill test):** Blind test: {CORRECT}/{TOTAL} deliveries identified correctly. Hardest to hear: {EMOTION}. Small sample, honest number.
5. **X (when deployed):** It's live. Listen, don't read: {LIVE_URL}

## Submit NOW
1. Send update: repo link, products your code actually calls (stage: Started).
2. Submit each post link after publishing. Reviews take about 3 hours and pause 12-8 AM IST, so send before midnight.
3. File one real product feedback (+10).
4. Check email for Beta access.