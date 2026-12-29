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

## 04 · What did the transcript miss?

| Element | Source and use | License or permission basis |
| --- | --- | --- |
| Gameplay and illustration | XForce’s [SAME WORDS](https://same-words-ten.vercel.app/) and original [portrait art](../web/portraits.webp). [Read-only capture](04_engine/capture.cjs) of The offering, Lab and a fresh park bench. | Owner’s product shown with permission. No live guesses were added. |
| Hindi audio | Three approved c03 WAVs generated with Sarvam’s latest TTS model. Played at source speed with identical gain. | Owner-approved gameplay clips, subject to the [Sarvam output terms, section 17](https://www.sarvam.ai/terms-of-service) and applicable account and preview terms. |
| English narration | Eleven original lines synthesized with the [Sarvam speech API](https://docs.sarvam.ai/api-reference/text-to-speech/convert). [Timing and cache](04_engine/narrate.py). | Generated for the project under [Sarvam’s terms](https://www.sarvam.ai/terms-of-service). |
| Music | Original 104-second instrumental generated with OpenAI Sound for this edit. The private WAV and continuation file stay together. The mix uses a local copy of that WAV. | Generated output under the [OpenAI Terms of Use, Content](https://openai.com/policies/terms-of-use/). No third-party song, sample or reused film score. |
| Effects | Original switch clicks, endpoint ticks and air sweeps synthesized by [the local mixer](04_engine/mix.py). | Project-generated DSP. No sampled recordings. |
| Diagrams and typography | [Measured evidence](04_engine/AUDIT.md) rendered with local [Inter](../web/inter-license.txt) and [Noto Sans Devanagari](../web/noto-license.txt). | Original charts. Both fonts use SIL Open Font License 1.1. See [engine and tool audit](TOOLS.md). |

## 05 · Which voice sounds sad?

| Element | Source and use | License or permission basis |
| --- | --- | --- |
| Game, artwork and report | XForce's [SAME WORDS](https://same-words-ten.vercel.app/). [Local gameplay](05_finale/capture.cjs) of The river steps with a known solution, a real scorecard and a fresh challenge. [Read-only captures](05_finale/proof.cjs) of the public Lab and scoped report. | Project materials used for their owner's launch. The demonstration stays out of audience results. |
| Voices A, B, C and replay | The approved Hindi performances from case c07, generated with Sarvam’s latest TTS model. The game clips all receive the same gain. C plays again in full. | Approved by the project owner, subject to [Sarvam's output terms](https://www.sarvam.ai/terms-of-service) and applicable account or preview terms. |
| English narration | Eleven lines from the [approved script](05_finale/PLAN.md). [Synthesis and timing](05_finale/narrate.py) use Sarvam’s [public English speech service](https://docs.sarvam.ai/api-reference/text-to-speech/convert). | Generated for the project under [Sarvam’s terms](https://www.sarvam.ai/terms-of-service). |
| Original score · The river steps | Fresh 90-second instrumental generated in OpenAI Sound. Muted plucks, brushed percussion, piano and bass. The [mix](05_finale/mix.py) mutes the score for gameplay and realigns the ending to the title. The signed companion and original stay in the private workspace. | Generated output under the [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/). No third-party music or earlier film score. |
| Interaction effects | Original taps, sweeps and impact produced by the [mixer](05_finale/mix.py). | Project-generated effects. No external sound library. |
| Graphics, type and tools | [Original portraits](../web/portraits.webp), the product mark, PCM waveforms and aggregate labels from the [dated report](05_finale/evidence.json). Local [Inter](../web/inter-license.txt) and [Noto Sans Devanagari](../web/noto-license.txt). | Both fonts use SIL OFL 1.1. See the [tool audit](TOOLS.md) for Playwright, GSAP, HyperFrames and FFmpeg. |
