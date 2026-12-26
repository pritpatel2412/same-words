# SAME WORDS · Films remaining

Leave the first film untouched. Each of the four remaining releases answers a different question and has its own opening, music, main sequence and outcome. The final film gets a fresh recording and a result that can be checked on the day.

| Release | Hook and one message | Reserve for this cut | Audio direction |
| --- | --- | --- | --- |
| [Day 2 · Demo](02_demo/PLAN.md) · 96 s | **Does fear need subtitles?** A player tries one case in a language they choose. | English clues, Hindi to Gujarati, three complete performances, real guess, verdict replay, then a fresh Hindi challenge. | Light, restrained percussion with unscored windows for every voice. |
| Day 3 · Proof · 70–80 s | **Coat or court?** When a performance changes, check what comes back from the recognizer. | The cinema coat, actual Hindi source and Saaras transcript, the Lab verification count, then the four mismatches. No player study needed. | Close, documentary voiceover. A dry, original mechanical rhythm gives way to the full clip. |
| Day 4 · Engine · 95–110 s | **How do you hide a clue in a voice?** Follow one real line through its build. | The offering. Trace the actual saved sentence, text gate, voice generation, Python’s assignment and verification, then reveal its real waveform on the suspect card. The diagram maps to stored artifacts. | A new sparse electronic motif. Each layer enters when its corresponding part of the pipeline appears. |
| Last day · End-to-end results · about 90 s | **Could a reader solve this without sound?** Start with one unplayed round and end with the measured answer. | The window table. One full Hindi journey, the recorded verdict and link, fresh recipient, then the live report and the Reader control. Reserve Duel for a verified consented demonstration if a real pair and votes exist. Otherwise keep the focus on the verified game. | A new, warm instrumental theme with a clean break for the actual puzzle. |

## Evidence set aside

- **Day 3.** The first word in the approved `c06` source is **कोट** (coat). The saved transcript has **कोर्ट** (court). This is one mismatch in six normalized words. Play the actual clip before showing the transcript. Do not attribute the difference to the speaker, the synthesizer or the recognizer without evidence. At planning time, 68 of 72 approved clips had exact normalized transcript matches. Four differed, in `c04`, `c06`, `c16` and `c19`. Recompute from the [fact register](FACTS.md) at production.
- **Day 4.** Tie every diagram to one verified example from [the pipeline](../pipeline), [the published Lab snapshot](../data/lab_snapshot.json), and the [running interface](../web/lab.js). Separate build-time generation from pre-recorded playback. Keep provider keys, private model identifiers, file paths and answer keys outside the frame.
- **Final day.** Refresh [Reader](../web/reader.js), [the game report](../api/statistics.py) and [the stored control run](../data/reader_snapshot.json) immediately before recording. The saved text-only run had 3 hits in 8 rounds. Use the same eight-round filter for any listener comparison. Show denominators, collection date, and uncertainty. Distinguish first guesses, browser sessions and verified people. Small samples cannot establish which group is better.
- **If traffic remains sparse**, use the real end-to-end outcome of the demonstrated round and the measured Reader run as the closing result. State the limited sample plainly. Exclude local test votes, simulations and private recordings. Do not claim an event win, final ranking or user growth without current evidence.
- **If Duel is included**, verify the full creation, sharing, voting, creator-results and deletion flow on the deployed build. Obtain the recorded person's permission for publication. Count emotion matches separately from human identification. No test tones or QA votes in the film.

## Release boundaries

Each film gets its own script, shot list, three review frames and approval before production. Day 2 deliberately leaves the Lab evidence, the Reader comparison, private Duel results, full audience findings and final submission story available for later releases. Use the public phrase “Sarvam’s latest TTS model” for the game voices.
