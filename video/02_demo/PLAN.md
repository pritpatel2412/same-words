# Day 2 · Does fear need subtitles?

**A 96-second YouTube demo for someone who has never played SAME WORDS.** Keep one real player in one browser, from the first clue through a Gujarati verdict and into a fresh Hindi round. Let viewers commit to a suspect before the English translation arrives.

**Opening promise**
“Does fear need subtitles?”

**One invitation**
“Try a language you don’t speak.”
[same-words-ten.vercel.app/?ui=en](https://same-words-ten.vercel.app/?ui=en)

## Three style frames

The local stills show the delivery composition at 1.2, 16.5 and 24 seconds. They use the original [portraits](../../web/portraits.webp) and real pixels from the [recorded journey](capture.cjs). The review frames stay alongside the other private [evidence](../evidence/day2/).

| 00:00 · Question | 00:16 · Language switch | 00:24 · Listening test |
| --- | --- | --- |
| ![Opening portraits](../evidence/day2/01-hook.png) | ![Native language picker](../evidence/day2/02-switch.png) | ![Gujarati suspect cards](../evidence/day2/03-listen.png) |
| Three narrow cuts through the portraits echo the sound mark. The question is fully readable in frame one. | Keep the current blue selection in place until the live Gujarati click. Keep the cursor off the script. | Preserve the Gujarati statement and all three native controls. Let the waveforms pull focus. |

## Timed script and shot list

The English column is the recorded narration. Leave the Hindi and Gujarati writing on the live screen. Subtitle Gujarati in the optional English SRT. Delay the spoken translation until after the choice.

| Time | Picture, action and result | English narration | Sound and motion |
| --- | --- | --- | --- |
| 00:00–00:05 | **Does fear need subtitles?** Three real silhouettes at right. No logo or preamble. | — | The three windows open into the live portrait cards. A soft pulse enters on the third beat. Works muted. |
| 00:05–00:13 | Pull up from the cards into **The park bench**. Hold on the hat under the bench and the English witness clue. | “Grandpa’s hat is missing. A witness remembers one thing about whoever moved it. Their voice shook with fear.” | One slow push. Hold the clue without covering it. |
| 00:13–00:21 | On the English game, click **Audio · Hindi**. Frame the top two choices in **Foreign ear**. Choose Gujarati. Keep the English clue in frame as the statement changes. | “I’ll keep the clue in English and switch the voices to Gujarati. You can play this case in ten languages.” | **Same clue. New voices.** Move from the real dropdown into the Gujarati line. Two quiet clicks. |
| 00:21–00:26 | Full-width lineup. **Listen for the tremble.** Cursor approaches A. | “All three say exactly the same thing. Listen for the tremble.” | Fade the bed completely before the first consonant. |
| 00:26–00:30 | Play A. Hold on the live waveform through the pause after the first word. Keep the entire tail. | — | Original A from 26.20 to 29.32. No music, narration or effects. |
| 00:30–00:36 | Click A’s emotion tag. Show its selection and the first progress dot. | “There’s a long pause, but the voice stays steady. I’ll tag A neutral.” | A quiet confirmation after the tag. No editorial label over the card. |
| 00:36–00:40 | Start B and let it finish. | — | Original B from 36.30 to 39.26. No bed. |
| 00:40–00:45 | Tag B and let the second dot fill. Settle on C. | “B hesitates, then rushes through the ending. That sounds afraid to me.” | Follow the cursor across one card boundary. |
| 00:45–00:48 | Play C in full. | — | Original C from 45.10 to 47.82. No bed. |
| 00:48–00:53 | Tag C and show all three selections. Hover between B and C. | “C sounds brighter. I’ll mark happy. Listen to those two again.” | Leave a fraction of a second between movement and sound. |
| 00:53–00:59 | Replay B, then C. Both native cards stay visible. No artificial graphic suggesting which answer is right. | — | B at 53.00–55.96 and C at 56.18–58.90, dry and uncut. |
| 00:59–01:07 | Give viewers a beat. Select the portrait, show the actual ready state, and click **Accuse**. | “Make your pick. I’m going with B. Listen to how her voice changes right after that pause.” | The same cursor makes the choice. Resume the pulse only after both takes are over. |
| 01:07–01:15 | Hold the actual returned verdict and the three **You heard / Intended** rows. Keep the first attempt, even if the pick misses. | “Here’s what they were saying. The hat was placed under a bench. And here’s how my guesses lined up.” | One restrained accent on reveal. Slowly settle on the row about to replay. |
| 01:15–01:21 | Use the replay button beside the actual culprit in the verdict. Hold the recorded answer. | — | Reserve the full six seconds. Let the last syllable decay before starting the switch. |
| 01:21–01:30 | Click **Try this case in another language**. Show Gujarati marked complete, choose Hindi, and land on its fresh unplayed cards. | “Now that I know the words, I want to hear it again. Same bench, same missing hat. This time, Hindi.” | Match the park art between states. Leave the new case unsolved. |
| 01:30–01:36 | End on **Try a language you don’t speak.** Keep the public URL in view. | “Pick a language you don’t speak. See if you can hear the clue.” | Quiet resolution, single white pill on the near-black canvas, six-second hold. |

## Capture and evidence

- [Player flow](../../web/game.js) and [panels](../../web/panels.js) define the controls. Enter via `/?ui=en` with a clean profile. A fixed `play` invitation hides the audio switcher. The language chip in the header opens Language Wars. Use the actual audio selector beside the statement.
- Approved case `c11` reads “ટોપી એક બેન્ચ નીચે મૂકવામાં આવી હતી.” The estimated English meaning is “The hat was placed under a bench.” Source lengths are 3.12, 2.96 and 2.72 seconds. Reproduce with the [fact-register WAV command](../FACTS.md) selecting `c11`. The three demonstration selections follow an audition of those recordings. They are demonstration choices. Only the app returns the answer.
- Deliver 1920 × 1080 at 30 fps, H.264 yuv420p, stereo AAC 48 kHz. Use HyperFrames locally, English Sarvam narration near 140 wpm and a new light percussive score. Keep game lines clear. Master near −14 LUFS and −1 dBTP. The approved storyboard uses Gujarati following the language correction. The English interface remains constant throughout.
- Keep one continuous player journey. No cuts to a separate browser, analytics page or unrelated feature. Keep all camera moves on the current case. Match each click to the state that follows it. Apply the project’s readability rule to editorial text and audit a frame every two seconds before delivery.
