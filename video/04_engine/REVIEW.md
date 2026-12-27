# Day 4 · What did the transcript miss?

**Final duration 1:44.** English narration follows one Hindi line through The offering, then changes to a separate English blind listening pilot. The edit reveals this case’s answer. The finale still has a full playthrough, share flow and current Reader comparison available.

[YouTube kit](youtube.md) · [Post draft](post.md) · [Captions](captions.srt) · [Credits](../CREDITS.md) · [Evidence](AUDIT.md)

## Editorial review

| Area | Score | What I checked |
| --- | --- | --- |
| Hook | 9/10 | The question, matching times and actual waveforms read on mute from frame one. The beam takes exactly 2.56 seconds to travel between the endpoint ticks. |
| Clarity | 9/10 | English narration explains the real Hindi case. The English test has its own heading, sample size, denominators and statement about the low result. The longest pitch range belongs to C, while B carries the intended fear. |
| Product visibility | 9/10 | The live game appears five seconds in. Ten captured screens and 332 native playback samples support the camera moves. Some Lab detail is small at mobile size, so the edit repeats the essential counts in large type. |
| Motion | 8/10 | Eased camera travel, aligned waveforms, three independent branches, marker sweeps and an animated count grid guide attention. The shot changes use one camera clock and short shutter sampling. |
| Audio | 9/10 | The English voice runs at 139 wpm. A and B play back to back with a clear gap. C is isolated later. The score and all effects drop out around the game audio. The narrator resumes after the waveform ends. |

## Checks on the deliverable

- H.264, yuv420p, 1920 × 1080, 30 fps, 3,120 frames. Stereo 48 kHz AAC, 224 kbps target. Both streams start at zero and run for 104.000 seconds. Fast-start MP4, 46,038,451 bytes.
- Final audio measured −14.05 LUFS integrated and −1.34 dBTP. The score is a new 120 BPM instrumental. Eight original contact sounds and seven air sweeps follow the edit. The game WAVs have the same fixed gain, with no timing or dynamic changes.
- Original Hindi A starts at 11.10 s, B at 14.18 s and C at 58.20 s. The 34 English subtitle cues cover the eleven narration takes, A and B together, and C. The translated line holds across each performance. Caption checks cover boundaries, spacing and line lengths.
- Examined a 6 fps draft contact sheet and corrected the Hindi line’s anchor, number transitions, opening crop and thumbnail spacing. Reviewed the revised animation frames before the delivery render. Removed two seconds of renderer warm-up on a keyframe. The full decode check found no black frames or decode errors.
- Examined [52 final frames at two-second spacing](../../data/killtest/day4/final-sheet.jpg) and [15 action frames](../../data/killtest/day4/timing-review.jpg), including first and last frames. No exposed key, email, private document, browser chrome or listener identifier was visible. The game’s automatically generated session nicknames remain in its original interface.
- The HyperFrames run reported two non-blocking lint warnings, zero errors. Ruff and both waveform tests passed. The tracked Python suite had 68 passes. Full local discovery had 88 passes and two subtests, with a TestClient deprecation warning. Only the broader run includes locally generated working directories.

## Rebuild from retained private sources

The [tools audit](../TOOLS.md) covers the local render stack. Use the audited tool versions, the previously approved catalogue, the retained captures and the private score. No credentials are needed for offline playback, assembly or rendering. Run from the project root.

1. Retain the previous session in `data/killtest/day4` for exact repeatability. For a new recording, use [capture.cjs](capture.cjs) in a fresh work directory with local Playwright and Chrome. It requests public pages and audio, checks the original bytes and only clicks playback and Lab controls. The app generates fresh aliases and future deployments can change the UI. Recheck positions for a new session.
2. Run `python -I -S -B video/04_engine/narrate.py` to restore the cached English voice. Only the explicit generation flag can request additional billable audio. Run the project's Python on [mix.py](mix.py) with `music.wav` present to produce the PCM master and captions.
3. Run `python video/04_engine/prepare.py data/killtest/day2-film/film/assets/gsap.min.js` with the available Pillow installation. This copies the GSAP runtime only. The scenes, score and playthrough are new. Use `node video/04_engine/inspect.cjs` to export stills and the 1280 × 720 four-word thumbnail. Supply `PW_MODULE` if the installed Playwright is outside normal resolution.
4. [render.cjs](render.cjs) records the environment restrictions and options used for the local HyperFrames CLI. Pass the path to the audited 0.10.46 `bin/hyperframes.mjs` followed by `draft` or `delivery`. Inspect the draft before rendering for delivery. Use the two-second keyframe interval and retain the warm-up.
5. Run `python video/04_engine/finish.py` to trim, mux, probe, measure and produce the contact sheet. Review the new export before manual publication. The working media, final MP4 and thumbnail are ignored by Git.
