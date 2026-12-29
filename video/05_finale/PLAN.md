# SAME WORDS · Can you hear sadness?

**Final launch film · 90 seconds · 1920 × 1080 · 30 fps · YouTube and the hackathon judges**

Give the viewer the same decision a player makes. Follow it through a verdict, the shareable challenge and the listening report. The opening question comes back at the end with a surprising answer from the game.

## Three style frames

| 00:02 · Play along | 00:07 · Find the clue | 01:18 · Read the result |
| --- | --- | --- |
| ![A, B and C with measured waveforms](../evidence/finale/01-opening.png) | ![The river steps in the game](../evidence/finale/02-scene.png) | ![Five neutral labels and two sad labels](../evidence/finale/03-finding.png) |

The first and last stills are film graphics. The middle is a crop of the [existing game screenshot](../evidence/catalogue/c07-hi-IN.png). Each waveform spans one complete take. The three portraits are in case order. The seven faces represent **labels**, grouped by response.

## Script and shot list

| Time | Picture and motion | English narration or original audio | Sound |
| --- | --- | --- | --- |
| 00–04 | **Which voice sounds sad?** Three portraits and their waveforms from frame one. Hold the question. The outlines settle into the actual game cards. | “Three suspects. Exactly the same words.” | Three soft plucks land under A, B and C. |
| 04–10 | Open **The river steps**. Travel from the bottle to the witness clue and down to Play all. | “A bottle vanished by the river. A witness says whoever took it sounded sad.” | A low pulse stops before the first voice. |
| 10–21 | Play A, B, C. Follow the active player across the screen. Keep one subtitle, **The bottle was on the stone.** | Three full Hindi recordings of “बोतल पत्थर के ऊपर रखी थी।” A at 10.30, B at 13.30, C at 16.70. | Original takes of 2.40, 2.80 and 3.60 seconds. No effects, music or narration. |
| 21–24 | All three portraits return. Give viewers a beat to pick. | “Who would you pick?” | One quiet breath of silence. |
| 24–31 | Follow the cursor through Angry, Happy, Sad. Choose C and press Accuse. | “I’m tagging A as angry, B as happy, and C as sad. Let’s go with C.” | Dry clicks on choices. Bass resolves on the verdict. |
| 31–36 | Hold the actual verdict. Push in on C’s replay. | “It was C. Listen to the pause in that last line.” | Let the score drop away. |
| 36–40 | Replay C in full. Highlight the waveform only as it plays. | “बोतल पत्थर के ऊपर रखी थी।” | At 36.15, original recording, no other sound. |
| 40–49 | Open Score, show the real badge, copy the link and open it in an empty browser session. Match the same river scene across both views. | “Here’s my scorecard. If I send you this link, you get the same case, with none of my answers.” | A soft latch at the badge and a sharp paper flick at the handoff. |
| 49–58 | Move from the fresh case into Lab. Carry one line through three performances and back to the emotion choices. | “We built Same Words to test Sarvam’s latest text-to-speech model. Every guess tells us how the performance came across.” | A new warm instrumental builds under the voice. |
| 58–69 | Frame the Reader’s two bars. Leave the input labels and denominators visible. Follow the link to the same Hindi case pool in Report. | “The text-only Reader solved three of eight cases. With voices and a witness clue, six of eight first guesses were right. That’s a small sample.” | Two muted notes mark the two results. |
| 69–80 | Move into the sad row. The counts resolve into seven faces. Five go flat. Hold **5 of 7 labels were neutral.** | “But look at sadness. Across these Hindi cases, seven labels were for voices meant to sound sad. Five of those labels were neutral.” | Five quiet ticks. Let the last two faces hold still. |
| 80–85 | Cut back to the original C portrait, then open an unplayed mystery. | “That’s the part we’d test next. When does sadness sound neutral?” | Brief held chord. |
| 85–90 | The real waveform mark settles next to **Same Words**. Hold **Play a case** and **same-words-ten.vercel.app** to the last frame. | “Play a case and tell us what you hear.” | Resolve on the last word. |

## Proof and release boundaries

- [Case](https://same-words-ten.vercel.app/?play=c07&ui=en) · English interface with Hindi audio. The chosen tags are a worked example with a known answer. Use the actual local game and scoring endpoints on a disposable session. No film vote goes into the public results. No challenge is sent.
- [Snapshot](evidence.json) · Public [Reader](https://same-words-ten.vercel.app/api/reader) and [scoped report](https://same-words-ten.vercel.app/api/report?cohort=reader) read at 06:05 IST on 29 December 2026. The text run on 25 December used the [eight saved case IDs](../../data/reader_snapshot.json). The eight recorded first guesses can repeat a case across sessions. They do not establish eight distinct people or one play per case. The two conditions have different inputs. No causal claim.
- Open [the report](https://same-words-ten.vercel.app/report?cohort=reader) before capture. Verify both counts and the sad row again. Label any historical graphic with its observation date. Keep changing live figures and the local example separate.
- [Report code](../../api/statistics.py) uses the intended delivery for the row and the listener's label for the column. The sad row is pooled across eligible case plays. The seven labels do not all refer to this example. One person can contribute multiple answers.
- Target a fresh original score at 120 BPM with subdued plucked strings, brushed percussion and a warm bass note. Keep absolute silence under the four gameplay clips. English narration around 140 wpm. Master near −14 LUFS and below −1 dBTP.
- Follow [DESIGN.md](../../DESIGN.md). Local Inter, Noto Devanagari and the game's own art. Eased moves, stable reading holds, deliberate action cuts. No simulated controls, personal details, private model names, or invented testimonials.
- Deliver the checked H.264/AAC master, English subtitles, four-word thumbnail, YouTube kit, post draft, evidence and review. The owner handles publication.
