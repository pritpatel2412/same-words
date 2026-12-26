# Production credits

## 01 · The Last Bus

| Element | Source and use | License or permission basis |
| --- | --- | --- |
| Game and illustration | XForce’s SAME WORDS. Local app at checkout `87ebb28`, [scenes](../web/scenes.webp), [portraits](../web/portraits.webp) and [mark](../web/mark.svg). The demonstration runs the actual UI and scoring endpoints on disposable SQLite. | Project assets used for its own launch at the owner's request. No general redistribution grant implied. |
| Suspect A, B and C | The three approved Hindi recordings in case `c02`, generated with Sarvam’s latest TTS model. Reuse of the original game performances, with common gain and sample-rate conversion. | Approved by the project owner for the game and launch. [Sarvam terms §17](https://www.sarvam.ai/terms-of-service) govern generated output, subject to any applicable account or preview terms. |
| English narration | Original approved script, synthesized by Sarvam's public English narration voice. Six takes. Cue one was time-compressed locally without changing pitch. See [voiceover.py](01_launch/voiceover.py) and the [speech API](https://docs.sarvam.ai/api-reference/text-to-speech/convert). | Generated for XForce under [Sarvam terms §17](https://www.sarvam.ai/terms-of-service). |
| Music · The Last Bus | Original 56-second instrumental made for this film using OpenAI Sound. Pizzicato strings, muted low pulse, clock ticks and felt piano. Source 0–7 s under the clue, then 8–56 s after the listening test. Local stem `music-56s-7ad6114fee98.wav`. | Generated output under [OpenAI Terms of Use, Content](https://openai.com/policies/terms-of-use/). No sampled commercial track or external library recording. |
| Sound effects | Original OpenAI Sound effects stem generated for the project’s earlier reel, `music-6.8s-a558856c9ba9.wav`. Filtered tap, metallic accent and short sweep. See [mix.py](01_launch/mix.py) for offsets, levels and placement. | Generated output under [OpenAI Terms of Use, Content](https://openai.com/policies/terms-of-use/). Only effects are reused. |
| Lettering | Inter Variable on titles and product screens. Noto Sans Devanagari in the game. | SIL Open Font License 1.1. [Inter](../web/inter-license.txt) and [Noto](../web/noto-license.txt). |
| Capture and editing | Playwright in headless Chrome, HyperFrames, GSAP timeline, FFmpeg for the final encode and QC. | See [tool audit](TOOLS.md). No third-party launch footage or music in the film. |

The WAVs, signed Sound companion files, local browser captures, manifests and renders stay in the owner's workspace. The output terms above describe the source of permission. They do not imply exclusive copyright in generated material.
