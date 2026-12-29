// node tests/empty-game.cjs with PW_MODULE pointing at Playwright if needed.
// All browser traffic is intercepted. Never navigate to the hosted game.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(process.env.PW_MODULE || "playwright");
const web = path.join(__dirname, "../web");

async function test(browser, width, origin, ui, local) {
  const page = await browser.newPage({
    viewport: { width, height: 780 }, serviceWorkers: "block", reducedMotion: "reduce",
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  let mode = "empty", requests = 0;
  const entry = { id: "c01", base: "c01", lang: ui === "gu" ? "gu-IN" : "hi-IN", scene: 0, title: "Test" };
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname;
    if (req.method() !== "GET" || url.origin !== origin) {
      errors.push(req.method() + " " + url.origin);
      return route.abort();
    }
    if (p === "/") return route.fulfill({ path: path.join(web, "game.html") });
    if (/^\/assets\/[\w.-]+$/.test(p)) return route.fulfill({ path: path.join(web, path.basename(p)) });
    if (p === "/api/cases") {
      requests++;
      if (mode === "error") return route.fulfill({ status: 503 });
      return route.fulfill({ json: mode === "empty" ? [] : [entry] });
    }
    if (p === "/api/cases/c01") return route.fulfill({ json: {
      ...entry, evidence: "Test", story: "Test", sentence: "Test", options: ["neutral"],
      suspects: ["A", "B", "C"].map((id, portrait) => ({ id, portrait, audio_url: "/test/" + id }))
    } });
    return route.fulfill({ status: 404 });
  });

  const el = selector => page.locator(selector);
  await page.goto(origin + "/?ui=" + ui + "&play=c01&extra=discard");
  await el("#empty-cases").waitFor();
  assert.match(await el("#empty-title").innerText(), { hi: /मामला/, en: /No cases/, gu: /કેસ/ }[ui]);
  assert.equal(await el("#read-results").getAttribute("href"), "/lab#reader-card");
  assert.equal(await el("#play-online").isVisible(), local);
  assert.equal(await el("#play-online").getAttribute("href"), local ? "https://same-words-ten.vercel.app/?ui=" + ui : null);
  assert.ok(await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll("#empty-cases a:not([hidden]), #retry")].every(control => {
        const box = control.getBoundingClientRect();
        return box.height >= 44 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
      });
  }), "Links must fit and be touch-friendly at " + width + " px");
  assert.equal(await el("#round").isVisible(), false);
  assert.equal(await el("#error").textContent(), "");
  assert.equal(requests, 1);

  mode = "ready";
  await el("#retry").click();
  await el("#round").waitFor();
  assert.equal(requests, 2, "Retry must bypass the cached empty catalogue");
  assert.equal(await el("#voices .voice").count(), 3);
  assert.equal(await el("#empty-cases").isVisible(), false);
  assert.equal(await el("#retry").isVisible(), false);

  mode = "error";
  await page.reload();
  await el("#error:not(:empty)").waitFor();
  assert.equal(await el("#empty-cases").isVisible(), false);
  assert.equal(await el("#retry").isVisible(), true);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: "chrome" });
  try {
    for (const width of [360, 1280]) {
      await test(browser, width, "http://127.0.0.1:8001", "hi", true);
      await test(browser, width, "http://localhost:8000", "gu", true);
      await test(browser, width, "http://[::1]:8001", "en", true);
      await test(browser, width, "https://localhost.invalid", "en", false);
    }
    console.log("Empty game, localized links, retry and server errors passed at 360 and 1280 px.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
