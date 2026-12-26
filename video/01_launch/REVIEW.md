# Day 1 · The Last Bus

**One listening puzzle in 70 seconds.** The launch uses a real playthrough of a one-case friend challenge from checkout `87ebb28`. The player makes an illustrative set of selections. The app returns the verdict, comparison and score. A new browser opens the copied invitation and starts with no answers selected. The call to action returns to the unspoiled Park Bench.

## Editorial review

| Area | Score out of 10 | Evidence |
| --- | --- | --- |
| Hook | 9 | The missing bag, the question and the bus stop carry the opening without sound. There is no opening logo. |
| Clarity | 9 | The English translation stays still for all three Hindi takes. The question gives the viewer time to pick before the cursor acts. |
| Product visibility | 9 | The game enters at 0:05. Its actual button states, waveforms, recorded verdict and two browser sessions carry the story. |
| Motion | 8 | The crop follows the clue, tags, and suspect. The question opens out of the cards. The cutoff for the score is deliberately tight. Wider controls move out of view in close-ups. |
| Audio | 9 | The English delivery averages about 142 words per minute. The three original statements play in full with no other audio. The reveal hits the returning score. |

### Playback and checks

Final MP4 as measured by FFprobe and FFmpeg

| Picture | Audio | Delivery |
| --- | --- | --- |
| 1920 × 1080, 30/1 fps, H.264 yuv420p, 2,100 frames | AAC stereo 48 kHz, −14.07 LUFS integrated, −1.35 dBTP | 70.000 seconds, 48,217,245 bytes. 1280 × 720 thumbnail. English SRT. |

- Reviewed the 6 fps draft and the 30 fps render. The local `review.jpg` is a five-column sheet taken every two seconds, beginning at zero. Additional checks covered fast cursor hits, the score, copy confirmation, the recipient's empty round and the final frame.
- Revised the question transition to prevent colliding titles, enlarged the portraits, isolated the actively speaking card and reframed the verdict comparison. The last pass removes a transient glimpse of the loopback address during the score transition. Only the public game hostname belongs in the end card.
- Added titles remain fully visible for at least 4.4 seconds for “Who took the bag?”, 9.3 seconds for the six-word translation, 4.9 seconds for “Who sounds angry?”, and 5.4 seconds for the final invitation. These exceed the requested hold times. English captions follow speech boundaries. The three Hindi cues are translated and identified by speaker.
- Verified the mastered WAV against all three original clips and checked the final AAC independently. Product windows are 12.60–14.60, 15.30–17.94 and 18.60–21.16. The opening five seconds are silent. Six narration cues and three suspect cues anchor the 16 subtitle entries.
- HyperFrames lint returned zero errors and two authoring warnings about the size of the generated document and a single canvas on one track. All seven beats use the same coordinate system to carry the camera across them. The production source separates the shot functions and packages them as a single seekable composition.
- All captures are from the real application using an isolated browser and local SQLite. The demo score is not a player study. No production guesses were submitted. The share action was verified locally without sending a message.
- Inspected 25 consecutive final frames around the switch to sharing, beginning at 49.9 seconds. Only the score and challenge controls are visible during the slide. The last frame holds the public URL.

## Rebuild on the production workstation

The source is in this folder. Keep captures, score, effect stem, voice takes and signed Sound companion files outside Git. Reproduction requires those local assets. The ignored production folder is `data/killtest/launch-day1`. Paths below assume it is the working directory. The renderer, capture browser, FFmpeg and GSAP are already installed on the workstation. See [tools](../TOOLS.md) and [credits](../CREDITS.md).

1. For a new capture only, serve a credential-free copy of the repository's API, pipeline, web app and approved local catalogue on loopback port 8158. Use a clean local state directory. Use `node ../../../video/01_launch/capture.cjs` followed by the same command with `--control`. The optional `PW_MODULE` points to the installed Playwright module. A separate take supplies the real Stop control. Audio playback in the capture browser runs slowly to sample real waveforms by media time. Only the original, normal-speed WAVs go into the film.
2. With the cached takes, run `python -I -S -B ../../../video/01_launch/voiceover.py`. Missing takes require the explicit billable flag described in the script. Review any replacements and refresh the caption boundaries. Use the project Python environment for `../../../video/01_launch/mix.py` to create the stereo master.
3. Run `python ../../../video/01_launch/prepare.py <path-to-local-gsap.min.js>` with Pillow available. Run `node ../../../video/01_launch/thumbnail.cjs` to export the three-word thumbnail.
4. Use the audited offline HyperFrames CLI 0.10.46 from this directory with `render film --fps 30 --quality delivery --workers 2 --keyframe-interval 2 --max-bitrate 16M --output <absolute-path-to-master.mp4>`. Disable telemetry, installation, skill updates and update checks. Only pass the required OS, cache and offline settings to the renderer. The project has no remote resources.
5. Run `python ../../../video/01_launch/finish.py`. This combines the video stream and mastered audio, checks codecs, dimensions, runtime, frames, levels, timing and thumbnail size, and generates the private review sheet. Inspect the sheet and the edit points before release. The exported MP4 and thumbnail remain in the local launch folder.
