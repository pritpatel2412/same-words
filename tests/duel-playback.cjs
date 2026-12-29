// Run with node tests/duel-playback.cjs. PW_MODULE may point to a local Playwright install.
// No application server, real recordings, external requests or database are involved.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(process.env.PW_MODULE || "playwright");

const web = path.join(__dirname, "../web");
const origin = "https://duel.invalid";
const id = "localTest01", api = "/api/duel/" + id;
const url = origin + "/duel?id=" + id;
const stats = { human: { n: 0, hits: 0 }, bulbul: { n: 0, hits: 0 }, total_votes: 0 };

// One second of silence lets Chrome drive the real media events and playback clock.
function silentWav() {
  const wav = Buffer.alloc(44 + 16000);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  return wav;
}

async function test(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 780 }, serviceWorkers: "block" });
  page.setDefaultTimeout(6000);
  const errors = [], votes = [];
  page.on("pageerror", err => errors.push(err.message));
  let disconnect;
  const pending = new Promise(resolve => { disconnect = resolve; });
  await page.route("**/*", async route => {
    const req = route.request(), target = new URL(req.url()), p = target.pathname;
    if (target.origin !== origin) return route.abort();
    if (p === "/duel") return route.fulfill({ path: path.join(web, "duel.html") });
    if (/^\/assets\/[\w.-]+$/.test(p)) return route.fulfill({ path: path.join(web, path.basename(p)) });
    if (p === api) return route.fulfill({ json: {
      duel_id: id, sentence: "किताब मेज़ पर है।", stats,
      clip_a_url: api + "/audio/A", clip_b_url: api + "/audio/B",
    } });
    if (p === api + "/audio/A" || p === api + "/audio/B")
      return route.fulfill({ contentType: "audio/wav", body: silentWav() });
    if (p === api + "/vote" && req.method() === "POST") {
      votes.push(req.postDataJSON());
      if (votes.length === 1) {
        await pending;
        return route.abort("failed"); // The first vote was saved, but the response was lost.
      }
      return route.fulfill({ json: {
        duel_id: id, emotion: "sad", human_side: "A", ai_side: "B",
        tags: votes[0].tags, picked_human: votes[0].human_pick,
        spotted_human: true, human_hit: true, ai_hit: false,
        stats: { human: { n: 1, hits: 1 }, bulbul: { n: 1, hits: 0 }, total_votes: 1 },
      } });
    }
    return route.fulfill({ status: 204 }); // Ignore unrelated navigation prefetches.
  });

  const el = selector => page.locator(selector);
  const fit = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth), "Horizontal overflow at " + width + " px");
  const locked = async selector => {
    assert.ok(await el(selector).count(), "Missing controls: " + selector);
    assert.equal(await el(selector).evaluateAll(
      nodes => nodes.every(node => node.matches(":disabled"))), true, "Expected disabled: " + selector);
  };
  const heard = side => page.waitForFunction(s =>
    document.querySelector("#badge-" + s).textContent.includes("Heard"), side);
  const tag = (side, emotion) => el("#tags-" + side).getByRole("button", { name: emotion, exact: true });
  const vote = el("#vote-duel");
  await page.goto(url);
  await el("#tags-B button").first().waitFor();
  await fit();
  await locked("#tags-A button, #tags-B button, #pick-A, #pick-B, #vote-duel");

  // Simulate a one-off browser play rejection. A retry must still play the actual WAV.
  await el("#audio-A").evaluate(audio => {
    audio.play = () => {
      delete audio.play;
      return Promise.reject(new DOMException("Test playback rejection", "NotAllowedError"));
    };
  });
  await el("#play-A").click();
  assert.match(await el("#hint-A").textContent(), /retry/i);
  await locked("#tags-A button, #pick-A, #pick-B, #vote-duel");
  await el("#play-A").click();
  await page.waitForFunction(() => document.querySelector("#audio-A").currentTime > 0.1);
  await el("#play-A").click();
  assert.ok(await el("#audio-A").evaluate(a => a.paused && !a.ended));
  // paused flips synchronously. Chrome dispatches the pause event on a later task.
  await el('#play-A[aria-label="Resume clip A"]').waitFor();
  await locked("#tags-A button, #vote-duel");
  await el("#play-A").click();
  await heard("A");
  await tag("A", "Sad").click();
  await locked("#tags-B button, #pick-A, #pick-B, #vote-duel");
  await el("#play-B").click();
  await heard("B");
  await locked("#vote-duel");
  await tag("B", "Happy").click();
  await locked("#vote-duel");
  await el("#pick-A").click();
  const sent = page.waitForRequest(req => req.url() === origin + api + "/vote");
  await vote.click();
  await sent;
  await locked("#tags-A button, #tags-B button, #pick-A, #pick-B, #vote-duel");
  disconnect();
  await page.waitForFunction(() => !document.querySelector("#vote-duel").disabled);
  assert.ok(await el("#duel-reveal").isHidden());
  await tag("A", "Angry").click();
  await tag("B", "Afraid").click();
  await el("#pick-B").click();
  await vote.click();
  await el("#duel-reveal").waitFor();
  assert.equal(votes.length, 2);
  assert.equal(votes[0].session, votes[1].session);
  assert.deepEqual(votes.map(v => [v.tags, v.human_pick]), [
    [{ A: "sad", B: "happy" }, "A"], [{ A: "angry", B: "afraid" }, "B"],
  ]);
  for (const [side, name] of [["A", "Sad"], ["B", "Happy"]]) {
    assert.deepEqual(await el("#tags-" + side + " button[aria-pressed=true]").allTextContents(), [name]);
  }
  assert.equal(await el("#pick-A").getAttribute("aria-pressed"), "true");
  assert.equal(await el("#pick-B").getAttribute("aria-pressed"), "false");
  assert.match(await el("#rev-kicker").textContent(), /picked clip A/);
  assert.match(await el("#rev-sub").textContent(), /Sad from the human and Happy from the AI/);
  await el("#play-B").click();
  await page.waitForFunction(() => document.querySelector("#audio-B").ended);
  assert.match(await el("#badge-B").textContent(), /AI/);
  await locked("#tags-A button, #tags-B button, #pick-A, #pick-B, #vote-duel");
  await fit();

  await page.evaluate(key => localStorage.setItem("sw-duels", JSON.stringify({ [key]: "test-only" })), id);
  await page.goto(url + "&preview=1");
  await page.getByRole("heading", { name: "Blind preview", exact: true }).waitFor();
  await el("#play-A").click();
  await page.waitForFunction(() => document.querySelector("#audio-A").ended);
  assert.ok(await el("#pick-bar").isHidden());
  assert.equal(await el(".fighter small:visible, .tag-row button").count(), 0);
  assert.equal(votes.length, 2);
  await fit();
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: "chrome", args: ["--mute-audio"] });
  try {
    for (const width of [360, 1280]) await test(browser, width);
    console.log("Duel playback, vote retry, and owner preview passed at 360 and 1280 px.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
