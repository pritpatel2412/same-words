# SAME WORDS · Final release review

**Which voice sounds sad?** · [Script and storyboard](PLAN.md) · [Evidence](AUDIT.md) · [YouTube kit](youtube.md) · [Post draft](post.md) · [Credits](../CREDITS.md)

This walkthrough reveals the answer to The river steps. The game interactions use a temporary local session with a known solution. The Lab and the Reader-filtered Report come from the public site. The result refers to the 29 December snapshot. This distinction is also in the description.

## Editorial review

| Area | Score | Review |
| --- | --- | --- |
| Hook | 9/10 | All three portraits, the question and the identical-words premise appear on the first frame. The viewer gets three complete takes and time to pick. |
| Clarity | 9/10 | English clues, the translation and the highlighted pause explain the Hindi puzzle. The final graphic answers the initial question with one response per face and the denominator on screen. |
| Product visibility | 9/10 | The game appears at four seconds. The edit follows the label choices, accusation, verdict, scorecard, recipient, model stage and report. Small secondary UI text is clearest at full resolution. |
| Motion | 8/10 | The three portraits settle into the game, the camera follows the playing voice, and the replay cursor follows actual audio peaks. Five expressions change in sync with five clicks. The report stays wide enough to show the selected cell and readout. |
| Audio | 9/10 | English narration is about 139 words a minute. Each Hindi performance runs at its original speed with the same gain. The mix removes all competing sound in the listening sections. The replay matches the first C take sample for sample in the PCM master. |

## Checks

- [Camera samples](../../data/killtest/finale/review-stills.jpg) and [draft](../../data/killtest/finale/rough-sheet.jpg). The first draft exposed a cold-start delay. The corrected composition loads the opening independently. All 540 post-trim draft frames passed. The subtitle now has clear space under C, and the report retains its right-hand readout.
- The gameplay capture sampled 271 native browser states during playback. The picture uses 234 distinct player samples chosen by media time. The gesture and replay times are set in [motion.js](motion.js).
- HyperFrames reported zero errors and two structural warnings about the length of the generated HTML file and its nested canvas. Both refer to the single seekable timeline. The composition has separate source files for its timing code, presentation and capture data.
- Ruff, JavaScript syntax, both waveform tests and 69 tests under `tests/` passed. Full local discovery, including additional local tests, passed 89 tests and two subtests with one existing Starlette TestClient deprecation warning.
- Checked the [45 two-second samples](../../data/killtest/finale/final-sheet.jpg) and [28 action and transition frames](../../data/killtest/finale/edits.jpg). The Lab and Report reflect the public snapshot. No credentials, email, private model identifier, browser chrome or raw listener data were visible.
- The [final master](final.mp4) runs 90.000 seconds. 2,700 frames, 1920 × 1080, 30 fps, H.264 yuv420p. Stereo AAC at 48 kHz. FFmpeg measured −14.01 LUFS and −1.29 dBTP. Both tracks start at zero. The full video decoded with no blank frames.
- The final decoded mono audio matches the auditioned AAC. The four listening windows matched the PCM master at their original offsets with waveform correlations of 0.99999 or higher. All 29 [caption cues](captions.srt) align to their speech or playback windows.
- [Release packaging](release.py) verified the five deliverables against the [local ZIP](../evidence/finale/SAME-WORDS-Finale.zip). The YouTube metadata and social copy are drafts. No upload or submission was made.
