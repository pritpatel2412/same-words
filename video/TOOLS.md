# SAME WORDS video tool audit

**Phase B · Day 1**

The local HyperFrames renderer and the launch guidance are available. The audit kept the existing global skills and renderer intact. It added no app dependencies and ran no installers.

## Local checks

| Check | Result | License |
| --- | --- | --- |
| `node -v` | 24.19.0, above the HyperFrames minimum of 22.19 | [Node.js terms and bundled notices](https://github.com/nodejs/node/blob/main/LICENSE) |
| `ffmpeg -version`, `ffmpeg -L`, `ffprobe -version` | 9.0.1 Essentials, with libx264 and libass | [GPL-3.0-or-later for this build](https://ffmpeg.org/legal.html) |
| `git --version`, `git-lfs version` | 2.55.0.windows.4 and 3.7.1. Renders stay out of Git and LFS. | [Git GPLv2](https://github.com/git/git/blob/master/COPYING), [Git LFS MIT](https://github.com/git-lfs/git-lfs/blob/main/LICENSE.md) |
| `playwright-cli --version` and local package manifests | CLI 0.1.27, Playwright and core 1.67.0-alpha-2026-12-17. See the [desktop capture evidence](INVENTORY.md). | [Apache-2.0](https://github.com/microsoft/playwright-cli) |
| HyperFrames package manifest, bin and launcher | Local CLI 0.10.46. The standalone launcher accepts an exact version. | [Apache-2.0](https://github.com/heygen-com/hyperframes) |

## Requested commands and decisions

| Request | Upstream check | Local decision |
| --- | --- | --- |
| `npx skills add heygen-com/hyperframes --skill product-launch-video` | No such skill in the [published list](https://github.com/heygen-com/hyperframes#skills). The current selector is `--skill hyperframes`. Its [launch reference](https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/types/launch.md) covers real product capture, camera moves and the reveal. | Installed. Use that reference. No similarly named third-party substitute. |
| `npx hyperframes skills update` | Valid [core refresh command](https://github.com/heygen-com/hyperframes#skills). It can install and replace global skills. | Skipped. All six core skills are present. The newer source differs and still requests usage reporting. The cached updater spawns a network installer with the parent environment. Retain the reviewed local version for this film. |
| `npx skills add https://github.com/latent-spaces/brag --skill brag` | Confirmed in the [brag README](https://github.com/latent-spaces/brag). [MIT](https://github.com/latent-spaces/brag/blob/main/LICENSE). | Already installed. Use the hook, action and payoff guidance. The older local guide refers to superseded HyperFrames subskills. Follow the current core launch reference for those steps. Skip bundled media, voice generation, sharing and the optional cue analyzer. |
| `npx skills add remotion-dev/skills` | Confirmed in the [Remotion skills README](https://github.com/remotion-dev/skills). No separate top-level skills license found in the reviewed tree. | Nine installed guides match the reviewed source. Remotion is a fallback only. The engine has a [separate license](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). |

The six HyperFrames core skills are `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video` and `style-sampling`. The installed files differ from the newer source snapshot.

Remotion's installed guides cover best practices, captions, creation, interactivity, markup, multimedia, rendering, Studio and upgrades. The comparison used [revision 2d81424](https://github.com/remotion-dev/skills/tree/2d814248b8204fd4ee081ec67a8d334f020a3b88). The remaining guides involve external documentation search, license checkout, component imports, map services or hosted rendering. They remain outside this setup. The confirmed individual or small-team use fits the engine's free tier. Review the terms with the owner before switching engines.

## Isolation requirements

- The [HyperFrames instructions](https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/SKILL.md) request an event. Omit usage events, account checks, feedback, sign-in, remote media helpers, uploads and cloud rendering. Some optional helpers inspect provider credentials or contact external services. They are unnecessary for locally supplied footage.
- The launcher and installer can pass their process environment to children. Use a clean working directory containing only the composition and approved assets. Allowlist basic OS and executable paths. Keep the project environment file and any credentials out of the directory, process environment, logs and browser. Only the project's own narration client may read the speech credential for the requested call.
- Pin the local renderer. Set `DO_NOT_TRACK=1`, `HYPERFRAMES_NO_TELEMETRY=1`, `HYPERFRAMES_NO_UPDATE_CHECK=1`, `HYPERFRAMES_NO_AUTO_INSTALL=1`, `HYPERFRAMES_SKIP_SKILLS=1` and `NO_UPDATE_NOTIFIER=1`. For an npm launcher also set `npm_config_offline=true` and `npm_config_ignore_scripts=true`. The skip flag makes the HyperFrames updater exit successfully without updating anything.
- Skill licenses cover the guidance or code they ship. Check the separate terms for the [GSAP runtime](https://gsap.com/standard-license/), audio, fonts and artwork used in the edit.

## Optional skills for approval

These are discovery results only. None was installed or run. Review each source, scripts and runtime terms again before installation.

| Need | Candidate | Why it could help |
| --- | --- | --- |
| Motion design | [LottieFiles motion-design](https://www.skills.sh/lottiefiles/motion-design-skill/motion-design) · [MIT](https://github.com/LottieFiles/motion-design-skill) | Check whether cursor movement, selection feedback and the answer reveal happen in a clear order. |
| Captions | [x-cmd whisper](https://www.skills.sh/x-cmd/skill/whisper) · license unverified | Compare a local speech-to-SRT pass against the script. Check the tool and model licenses and any downloads first. |
| Screen recording | [ECC ui-demo](https://www.skills.sh/affaan-m/ecc/ui-demo) · [MIT](https://github.com/affaan-m/ECC) | Plan repeatable Playwright takes for the continuous Day 2 walkthrough. Keep the actual app in control of every interaction. |
| Sound design | [Story-Film Skills sound-design](https://www.skills.sh/badgids/story-film-skills/sound-design) · [Apache-2.0](https://github.com/badgids/Story-Film-Skills) | Mark clicks, room tone and intentional silence so all three suspect voices play unobstructed. |
