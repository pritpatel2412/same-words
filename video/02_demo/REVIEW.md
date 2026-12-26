# Day 2 · Does Fear Need Subtitles?

A single game of The park bench in the English interface. In one browser, the player changes the audio from Hindi to Gujarati, compares three performances, makes a choice, hears the answer and returns to Hindi. The only invitation is to try a language you do not speak.

**Viewing note** — Pause at 0:59 to play along. The optional English captions translate the Gujarati as it is spoken. Keep captions off to try the puzzle without translation. The narrator gives the translation after the choice.

## Editorial review

| Area | Out of 10 | What I checked |
| --- | --- | --- |
| Hook | 9 | The question and three silhouettes read on the first frame with audio muted. The opening uses the game's artwork and goes straight into a playable screen at five seconds. |
| Clarity | 9 | The witness clue stays in English. The camera shows the language choice, each emotion tag, a second listen and the genuine answer table. The table explains how choosing the right suspect can still leave two emotions unmatched. |
| Product visibility | 9 | Captured controls, waveforms and comparison rows carry the story. The three-way shot is back in view at 0:59. The language close-ups focus on just the first two choices. |
| Motion | 8 | Portrait masks open to the live cards. The crop tracks one speaker, widens to compare two, then returns to all three. Short shutter sampling softens fast moves. The edit keeps most of the verdict chart outside the crop so viewers can follow the three emotion rows. |
| Audio | 9 | Ten English narration takes, 154 script words in 63.47 seconds of narration, about 146 wpm. All six game plays run at source speed with at least 120 ms of silence on each side in the PCM master. |

## Review log

- The real game ran on disposable local SQLite. Only the unrelated Duel files differed between the capture copy and the working UI and API at review. The case catalogue was byte-identical. No attempt entered the production statistics.
- Playwright recorded 21 full-page states at double pixel density and 459 samples of live waveform playback. The camera and cursor are editorial. The pointer follows the recorded control centers. We sampled the animated waveforms at reduced browser playback speed, indexed them by media time and paired them with the complete original WAVs. The two comparison replays reuse their corresponding waveform samples above the live selected tags.
- In the draft, the chip count updated before the blue rim settled. The edit now uses the settled chip pixels from the next captured state. The results close-up centers the full table. The final Hindi frame shows the new round without an answer. The first two menu options are the only languages shown in the picker.
- The title holds for 4.28 s, the switch title for over 4 s, the listening instruction for over 3.5 s, the three-word choice prompt for 2.55 s, the outcome for over 4 s, the Hindi return for over 3 s and the invitation for over 5 s. All meet the editorial hold rule. Closed captions run on the speech clock.
- Review sheets in the private production folder sample the 6 fps draft and 30 fps delivery at two-second intervals. The renderer reported two non-blocking lint warnings about the generated HTML size and the single canvas track. The composition shares one camera, one timeline and one set of capture coordinates.
- The game performances start at 26.20, 36.30, 45.10, 53.00, 56.18 and 75.25 seconds. [Finish checks](finish.py) validate all six caption intervals and compare the ten narration starts and ends with the local manifest.
- Frame inspection found a 0.40 s startup gap in the first render. [The opening export](thumbnail.cjs) waits for the actual composition to finish loading. The delivery mux takes precisely 60 frames from that same timeline before resuming the unchanged stream at its two-second keyframe. The fixed file passed a full black-frame scan. I inspected the 48-image final sheet plus the opening, cursor hits, choice prompt, reveal and closing frame. No private account detail, email or local URL appeared.

| Duration | Picture | Sound | Packaging |
| --- | --- | --- | --- |
| 96.000 s | 1920 × 1080, H.264 yuv420p, 30 fps, 2,880 frames | AAC stereo, 48 kHz, −14.02 LUFS, −1.40 dBTP | 58,696,181 bytes, fast start, 32 SRT cues, 1280 × 720 thumbnail |

## Rebuild with the private media

The [credits](../CREDITS.md) describe source permissions. Keep all local captures, voice takes, generated music, signed companion files and outputs outside Git. The working directory below is `data/killtest/day2-film`. The source directory is `../../../video/02_demo`. Use the installed tools in the [audit](../TOOLS.md), with no secrets in child-process environments.

1. Reuse the recorded session for this edit. To recapture, run the credential-free audit copy with a fresh SQLite state on port 8162. Copy the three approved `c11` files to `A.wav`, `B.wav`, `C.wav` in the working directory. Use `node ../../../video/02_demo/capture.cjs neutral afraid happy B` with the installed Playwright module. Verify the returned verdict, positions and timings before using another take.
2. Run `python -I -S -B ../../../video/02_demo/voiceover.py` to use cached takes. Regeneration needs the explicit billable flag, another listening pass and updated caption times. Use the project Python environment to run `../../../video/02_demo/mix.py --replay B` with the local score and effects.
3. Run `python ../../../video/02_demo/prepare.py <path-to-local-gsap.min.js>` with Pillow and `node ../../../video/02_demo/thumbnail.cjs`. Disable remote installs, telemetry and updates. Pass only OS, cache and offline variables to the audited HyperFrames CLI 0.10.46.
4. Render a draft with `render film --fps 6 --quality draft --workers 2 --output <absolute-path-to-draft.mp4>`. Inspect a contact sheet before the final render. For delivery use `render film --fps 30 --quality delivery --workers 2 --keyframe-interval 2 --max-bitrate 16M --output <absolute-path-to-master.mp4>`.
5. Run `python ../../../video/02_demo/finish.py` to mux, measure and save the review sheet. Watch the action points and inspect the sheet, captions and thumbnail before a manual upload.
