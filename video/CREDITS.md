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

## 02 · Does Fear Need Subtitles?

| Element | Source and use | License or permission basis |
| --- | --- | --- |
| Gameplay | XForce’s SAME WORDS, The park bench. The [capture script](02_demo/capture.cjs) runs the English interface from Hindi through Gujarati case `c11` and back to Hindi. [Portraits](../web/portraits.webp) supply the opening and closing masks. | Project material used for its own demonstration with the owner's approval. The local attempt stays out of public statistics. |
| Three Gujarati performances | The approved A, B and C game WAVs generated with Sarvam’s latest TTS model. Replay B and C as a pair, then B once more from the answer table. Each play uses the entire source at its original speed and the same gain. | Owner-approved recordings. [Sarvam terms §17](https://www.sarvam.ai/terms-of-service) govern generated output, subject to applicable account or preview terms. |
| English voiceover | Ten original [scripted](02_demo/PLAN.md) phrases generated via the [Sarvam speech API](https://docs.sarvam.ai/api-reference/text-to-speech/convert). [Local timing adjustments](02_demo/voiceover.py) preserve pitch. | Generated for XForce under [Sarvam terms §17](https://www.sarvam.ai/terms-of-service). |
| Score · Does Fear Need Subtitles? | A new instrumental commissioned through OpenAI Sound for this episode. Glassy synth notes and light percussion. The 96-second source `music-96s-f94a8429df71.wav` is identical to the local working copy `score.wav`. | Generated output under [OpenAI Terms of Use, Content](https://openai.com/policies/terms-of-use/). No third-party recording or earlier episode score. |
| Effects | Short taps and one reveal accent from the original OpenAI Sound effects file `music-6.8s-a558856c9ba9.wav`. [Mix automation](02_demo/mix.py) aligns the transients to the recorded actions. | Generated output under [OpenAI Terms of Use, Content](https://openai.com/policies/terms-of-use/). |
| Type and tools | [Inter](../web/inter-license.txt) for the display lettering. [Noto Sans Devanagari](../web/noto-license.txt) and browser-rendered Gujarati inside the live app. [Audited tools](TOOLS.md) include Playwright, Chrome, HyperFrames, GSAP and FFmpeg. | Inter and Noto use the SIL Open Font License 1.1. No font software is distributed in the video. |
