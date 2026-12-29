# SAME WORDS · Launch films

Each film poses a different listening question. The last film follows a new Hindi case through the verdict, a friend's challenge and [the public listening report](https://same-words-ten.vercel.app/report?cohort=reader).

| Film | Opening question | Featured sequence | Audio direction |
| --- | --- | --- | --- |
| [Day 1 · Launch](01_launch/PLAN.md) · 70 s | **Who took the bag?** | The last bus. A missing bag and a witness who remembers anger. | Pizzicato strings, a clock and piano. |
| [Day 2 · Demo](02_demo/PLAN.md) · 96 s | **Does fear need subtitles?** A player tries one case in a language they choose. | English clues, Hindi to Gujarati, three complete performances, real guess, verdict replay, then a fresh Hindi challenge. | Light, restrained percussion with unscored windows for every voice. |
| Day 3 · Archived concept | **Coat or court?** | No separate release planned. Keep the mismatch example in reserve. | — |
| [Day 4 · Engine](04_engine/PLAN.md) · 104 s | **What did the transcript miss?** | The offering. Two voices last 2.56 s each. Trace the six words through drafting, text scoring, assignment, performance and transcription. Close with the separate English pilot. | A new sparse electronic motif. Leave all three original performances clear. |
| [Finale · Results](05_finale/PLAN.md) · 90 s | **Which voice sounds sad?** | The river steps. Solve the case, replay the pause, open the badge and hand off a fresh challenge. Compare the Reader with first guesses and unpack the sad row. | A new plucked-string score with brushed percussion. Silence under every performance. |

## Evidence and interpretation

- **Day 3.** The first word in the approved `c06` source is **कोट** (coat). The saved transcript has **कोर्ट** (court). This is one mismatch in six normalized words. Play the actual clip before showing the transcript. Do not attribute the difference to the speaker, the synthesizer or the recognizer without evidence. At planning time, 68 of 72 approved clips had exact normalized transcript matches. Four differed, in `c04`, `c06`, `c16` and `c19`. Recompute from the [fact register](FACTS.md) at production.
- **Day 4.** Tie every diagram to one verified example from [the pipeline](../pipeline), [the published Lab snapshot](../data/lab_snapshot.json), and the [running interface](../web/lab.js). Separate build-time generation from pre-recorded playback. Keep provider keys, private model identifiers, file paths and answer keys outside the frame.
- **Final day.** The [29 December snapshot](05_finale/evidence.json) records 3 correct choices in 8 text-only Reader trials and 6 correct first guesses in 8 attempts with audio and a witness clue. Both draw from the same eight eligible cases. The case frequency and available information differ. Of seven labels on intended sadness, five were neutral. These small counts are a reason to investigate further. The local walkthrough contributed no observations. The public Duel panel had no votes at review time, so the film makes no claim about it.

## Release boundaries

Each film gets its own script, shot list, three review frames and approval before production. Use the public phrase “Sarvam’s latest TTS model” for the game voices. Keep the media local for the owner to publish.
