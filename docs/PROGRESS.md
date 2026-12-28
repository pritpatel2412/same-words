# Progress

## Phase 0 — Prep (2026-12-24, pre-kickoff)
- **Done:** Read all pack files; verified system clock (`2026-12-24 22:36:55 +05:30`); checked tools (`python 3.12.1`, `node v24.19.0`, `ffmpeg 9.0.1`, `git 2.55.0`, `gh`), `.env` key presence (values hidden: `SARVAM_API_KEY` present, `DATABASE_URL` present), `.gitignore` (added `.venv/` and `data/audio/`), GitHub repo URL (`HTTP 404` — not public or not created yet), and read-only `docs.sarvam.ai` search (no public preview-model docs; noted `language_code` vs `target_language_code` check for Phase 1). Updated `quality-gates/SKILL.md`, `docs/SPEC.md`, `phases/PHASE_2_cases_gates.md`, `phases/PHASE_3_render_pipeline.md` for G1 (`max <= 0.30` across `happy/sad/afraid/angry`, log all 5, 10+10 calibration test) and deployment-only `data/audio/`.
- **Skipped (intentional — pre-Dec 25):** No project code, no `.venv` install, no `git init`/commits, no API calls.
- **Known issues / Open:** No organizer Discord answers yet; `github.com/pritpatel2412/same-words` returns 404; confirm 2 friends for Day 1 blind test; line up 20+ players for Dec 26–28; `hackathon-updates` skill missing (using structured UPDATE CARD).
- **Next:** Wait for `"kickoff"` on Dec 25, 2026 to start Phase 1.

## Phase 1 — Adapter and blind listening test (2026-12-25)

- Pushed the Python 3.11 scaffold, cached Sarvam adapter, and render tests.
- Verified the private preview contract against Sarvam’s documentation and used the documented SDK to generate 30 English clips. The trial crosses five deliveries, three sentences, and two voices.
- Implemented private listener links with one shuffled order per listener, persistent labels, and overall and per-delivery accuracy.
- Generated the local report with 0 of 90 labels and no accuracy estimate. Phase 2 is pending the three-person blind listening test.
- Preview configuration, generated audio, the trial answer key, and the report stay local.
- Sarvam confirmed receipt of the Started update for the public GitHub repo. Leaderboard review is pending.

## Live sprint (2026-12-25)

- The initial listening sample contains one completed English session and 12 correct labels out of 30 (40%). Correct per delivery out of six: neutral 2, happy 1, sad 2, afraid 3, angry 4. The full three-person test is incomplete. Prit directed us to continue with a Hindi pilot using the partial result.
- Sarvam confirmed receipt of the Started update with XForce and the published X post. Review is pending.
- Eight Hindi cases passed the text gates. On 20 calibration examples, all 10 neutral items passed and all 10 emotional items were rejected at 0.30.
- All 24 candidate clips passed the audio checks and Saaras word-error limit. A cached rerun produced the same catalogue.
- The local Hindi pilot passed a 360-pixel browser check covering playback, three perception tags, accusation, and reveal. The test guess is separate from listening results. Case approval and public deployment are pending.

## Public game and language verification (2026-12-25)

- [Play Same Words](https://same-words-ten.vercel.app/) or [try two rounds](https://same-words-ten.vercel.app/?play=c01.c02&ui=en). All eight mysteries now include Hindi and Gujarati performances. The park bench also supports eight other spoken languages.
- Prit approved the initial 51 recordings and then the additional 21 Gujarati recordings. All 72 public WAVs matched their content hashes. The release contains 24 language-specific rounds. Sarvam Translate adapts one statement at a time, and each new version goes through the text and audio checks.
- The interface selector displays its current language. Hindi and Gujarati load matching voices. English uses English clues with Hindi audio by default. An independent voice selector enables the foreign-ear challenge.
- Verified the ten spoken versions at 360 pixels in a browser. Tested first-guess handling in a rolled-back database transaction. Review sessions stay out of the [listener report](https://same-words-ten.vercel.app/report).
- Scorecards are downloadable as PNGs. Challenge links contain the round IDs and interface language. The site serves localized descriptions, visible FAQs, structured data, link previews and a sitemap.
- Sarvam confirmed receipt of the Building update and six individually submitted X links. Leaderboard credit is tracked separately from submission receipts. Prit submitted feedback himself.

## Five-day sprint

- Language Wars is live. Ten teams play the same park-bench mystery. Standings show recorded first guesses and require five guesses before ranking a team.
- The Reader used Gemma 4 31B through Token Factory on the eight Hindi rounds. It matched three answers. The lab compares the result with live first guesses on the same rounds and a one-in-three random baseline.
- Prioritize the consent-based Human vs. Bulbul Duel, valid listener evidence, and checking the final submission from a fresh session. Confirm the official deadline and verify approvals on Sarvam's leaderboard. Video work requires Prit's approval.

## Reader and Duel · December 28

- [The Reader](https://same-words-ten.vercel.app/lab#reader-card) now opens a [report for exactly the evaluated rounds](https://same-words-ten.vercel.app/report?cohort=reader). Copied summaries preserve the selected rounds and voice. A missing snapshot produces an unavailable state instead of switching to every case.
- The Lab now leads into [Duel](https://same-words-ten.vercel.app/duel). It separates emotion matches on the two performances from identifying the human. Empty results invite a first vote. No demo votes were added to production.
- Verified that an extra Hindi case outside the run stays out of the comparison. Browser tests cover shared links, filter changes and both empty and populated Duel panels at 360 and 1280 pixels.
- The current first-guess sample is small and sessions may include testers. The new panel reports recorded votes, not verified individuals. Live recording and paid synthesis were outside this check.
