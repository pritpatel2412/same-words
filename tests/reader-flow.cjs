// node tests/reader-flow.cjs with PW_MODULE pointing at Playwright if needed.
// Only local assets and intercepted GET responses. Never use the OS clipboard.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(process.env.PW_MODULE || "playwright");
const lab = require("../data/lab_snapshot.json");
const web = path.join(__dirname, "../web");
const origin = "https://reader.invalid";
const moods = ["neutral", "happy", "sad", "afraid", "angry"];
const metric = (hits, n) => ({ hits, n, early: true, interval: n ? [0, 1] : null });

function report(params) {
  const reader = params.get("cohort") === "reader";
  const guesses = reader ? 2 : 1;
  const labels = guesses * (params.has("speaker") ? 1 : 3);
  const matrix = Object.fromEntries(moods.map(mood => {
    const n = mood === "neutral" ? labels : 0;
    const counts = Object.fromEntries(moods.map(key => [key, key === mood ? n : 0]));
    return [mood, { ...metric(n, n), counts }];
  }));
  return { players: 1, guesses, solved: metric(1, guesses), match: metric(labels, labels), matrix,
    languages: ["hi-IN", "gu-IN"], reader_rounds: reader ? 8 : null, covered_rounds: reader ? 1 : null };
}

async function test(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 780 }, serviceWorkers: "block", reducedMotion: "reduce",
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  let votes = 5;
  let coverage = 1;
  page.on("pageerror", err => errors.push(err.message));
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async text => { window.copied = text; } }
  }));
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname;
    if (req.method() !== "GET" || url.origin !== origin) return route.abort();
    if (p === "/lab" || p === "/report") return route.fulfill({ path: path.join(web, p + ".html") });
    if (/^\/assets\/[\w.-]+$/.test(p)) return route.fulfill({ path: path.join(web, path.basename(p)) });
    if (p === "/api/lab") return route.fulfill({ json: lab });
    if (p === "/api/reader") return route.fulfill({ json: {
      model: "gemma4", reader: metric(3, 8), listeners: coverage ? metric(1, 2) : metric(0, 0),
      covered_rounds: coverage, chance: 1/3
    } });
    if (p === "/api/duel/stats") return route.fulfill({ json: {
      total_duels: 1, total_votes: votes, human: metric(votes && 3, votes),
      bulbul: metric(votes && 2, votes), spotted_human: metric(votes && 4, votes)
    } });
    if (p === "/api/report") return route.fulfill({ json: report(url.searchParams) });
    return route.fulfill({ status: 404 });
  });

  const el = selector => page.locator(selector);
  const fit = async () => assert.ok(await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth <= innerWidth;
  }), "Horizontal overflow at " + width + " px");
  const choose = async (field, name) => {
    await el(field + " + .sw-dd-btn").click();
    await page.getByRole("option", { name, exact: true }).click();
  };
  const check = async (language, speaker, query) => {
    await el("#copy-summary:enabled").waitFor();
    assert.equal(await el("#language").inputValue(), language);
    assert.equal(await el("#voice").inputValue(), speaker);
    assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), query);
    assert.equal((await el("#sample").innerText()).includes("1 of 8 Hindi cases"), language === "reader");
    await fit();
  };

  await page.goto(origin + "/lab");
  await el("#reader-coverage").waitFor();
  assert.match(await el("#reader-coverage").innerText(), /2 first guesses across 1 of 8 Hindi cases/);
  assert.match(await el("#reader-method").innerText(), /more weight/);
  const duel = el("#duel-evidence"), rows = duel.locator(".cc-row");
  await duel.locator('a[href="/duel"]').waitFor();
  await rows.nth(2).waitFor();
  assert.equal(await rows.count(), 3);
  const results = await rows.allTextContents();
  assert.match(results[0], /Emotion.*human.*3\/5/i);
  assert.match(results[1], /Emotion.*AI.*2\/5/i);
  assert.match(results[2], /Spotted.*human.*4\/5/i);
  assert.match(await duel.innerText(), /early signal/i);
  assert.doesNotMatch(await duel.innerText(), /\b(winner|wins|won|beats|outperforms)\b/i);
  await fit();
  await el('#reader-card a[href="/report?cohort=reader"]').click();
  await check("reader", "", { cohort: "reader" });
  await choose("#voice", "Voice 1");
  const filter = { cohort: "reader", speaker: "0" };
  await check("reader", "0", filter);
  assert.match(await el("#match-ci").innerText(), /^2\/2/);
  await el("#copy-summary").click();
  await page.waitForFunction(() => window.copied);
  const copy = await page.evaluate(() => window.copied);
  assert.match(copy, /Reader.*Voice 1/);
  assert.match(copy, /1 of 8 Hindi cases/);
  assert.match(copy, /2 first guesses/);
  const url = new URL(copy.match(/https:\/\/\S+/)[0]);
  assert.equal(url.origin + url.pathname, origin + "/report");
  assert.deepEqual(Object.fromEntries(url.searchParams), filter);
  await page.goto(url.href);
  await check("reader", "0", filter);
  await choose("#language", "Gujarati");
  await check("gu-IN", "0", { language: "gu-IN", speaker: "0" });
  assert.match(await el("#match-ci").innerText(), /^1\/1/);

  votes = 0;
  coverage = 0;
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(origin + "/lab");
  await duel.getByText(/No votes yet/i).waitFor();
  await el("#reader-coverage").waitFor();
  assert.match(await el("#reader-coverage").innerText(), /0 of 8 Hindi cases/);
  assert.doesNotMatch(await el("#reader-card").innerText(), /more weight|same set/);
  assert.equal(await rows.count(), 0);
  await fit();
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: "chrome" });
  try {
    for (const width of [360, 1280]) await test(browser, width);
    console.log("Reader report, copy and reopen, language change and Duel evidence passed at 360 and 1280 px.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
