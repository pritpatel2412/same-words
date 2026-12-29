import { languages } from "./locale.js?v=15";
import { cachedFetch, enhanceSelect, prefetchTabs } from "./select.js?v=15";

const el = id => document.getElementById(id);
const voice = el("voice");
const language = el("language");
const initial = new URLSearchParams(location.search);
const requested = initial.get("language");
if (initial.get("cohort") === "reader") {
  language.value = "reader";
} else if (Object.hasOwn(languages, requested)) {
  language.add(new Option(languages[requested][1], requested));
  language.value = requested;
}
if (/^[0-2]$/.test(initial.get("speaker"))) voice.value = initial.get("speaker");
enhanceSelect(language);
enhanceSelect(voice);
prefetchTabs();
const pct = n => (100 * n).toFixed(1) + "%";
const interval = m => m.interval ? m.interval.map(pct).join(" – ") : "—";
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const emotions = ["neutral", "happy", "sad", "afraid", "angry"];
let latest = 0;
let currentReport = null;
let currentKilltest = null;

function download(name, type, body) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function renderRecall(matrix) {
  const chart = el("recall-chart");
  chart.replaceChildren();
  for (const mood of emotions) {
    const m = matrix[mood];
    const row = document.createElement("div");
    row.className = "recall-row";
    const name = Object.assign(document.createElement("span"), { className: "name", textContent: mood });
    const whisker = document.createElement("div");
    whisker.className = "whisker";
    const rail = Object.assign(document.createElement("div"), { className: "rail" });
    rail.append(Object.assign(document.createElement("i"), { className: "chance" }));
    if (m.n && m.interval) {
      const [lo, hi] = m.interval;
      const band = Object.assign(document.createElement("span"), { className: "band" });
      band.style.left = (lo * 100).toFixed(2) + "%";
      band.style.width = Math.max(1.2, (hi - lo) * 100).toFixed(2) + "%";
      const dot = Object.assign(document.createElement("span"), { className: "dot" });
      dot.style.left = ((m.hits / m.n) * 100).toFixed(2) + "%";
      rail.append(band, dot);
    }
    whisker.append(rail);
    const val = Object.assign(document.createElement("span"), { className: "recall-val" });
    if (m.n) {
      val.innerHTML = `<b>${pct(m.hits / m.n)}</b> · n=${m.n}${m.early ? " *" : ""}`;
    } else {
      val.textContent = "— · n=0";
    }
    row.append(name, whisker, val);
    chart.append(row);
  }
}

function drawRing(target, ratio, chance) {
  const r = 34, c = 2 * Math.PI * r;
  const val = Math.max(0, Math.min(1, ratio || 0));
  const ang = chance * 2 * Math.PI - Math.PI / 2;
  const tx = 42 + Math.cos(ang) * r, ty = 42 + Math.sin(ang) * r;
  const ox = 42 + Math.cos(ang) * (r + 6), oy = 42 + Math.sin(ang) * (r + 6);
  const arc = val > 0
    ? `<circle cx="42" cy="42" r="${r}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(val * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"/>`
    : "";
  target.innerHTML = `<svg viewBox="0 0 84 84">
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="#222" stroke-width="7"/>
    ${arc}
    <line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="#09f" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}
function sampleSize(report) {
  const sessions = report.players === 1 ? "1 session" : report.players + " sessions";
  const guesses = report.guesses === 1 ? "1 first guess" : report.guesses + " first guesses";
  const parts = [sessions, guesses];
  if (report.reader_rounds && Number.isInteger(report.covered_rounds)) {
    const cases = report.reader_rounds === 1 ? "case" : "cases";
    parts.push(`${report.covered_rounds} of ${report.reader_rounds} Hindi ${cases}`);
  }
  if (report.guesses < 20) parts.push("early signal");
  return parts.join(" · ");
}

function render(report) {
  currentReport = report;
  el("export-json").disabled = el("export-csv").disabled = el("copy-summary").disabled = false;
  for (const lang of report.languages) {
    if (![...language.options].some(o => o.value === lang)) {
      language.add(new Option(languages[lang]?.[1] || lang, lang));
    }
  }
  el("sample").textContent = (report.reader_rounds ? "Reader · " : "") + sampleSize(report);
  const traffic = el("traffic-summary");
  if (traffic && report.traffic) {
    const {browser_like, automation_hint, unknown} = report.traffic;
    traffic.textContent = `${browser_like} browser-like · ${automation_hint} automation signals · ${unknown} unclassified sessions`;
    traffic.hidden = false;
  }
  for (const [name, chance] of [["solved", 1 / 3], ["match", 0.2]]) {
    const m = report[name];
    el(name).textContent = m.n ? pct(m.hits / m.n) : "—";
    drawRing(el(name + "-ring"), m.n ? m.hits / m.n : 0, chance);
    el(name + "-ci").textContent = `${m.hits}/${m.n} · CI ${interval(m)}`;
  }
  const top = (report.top_confusions || [])[0];
  if (top) {
    el("spot-title").textContent = "Most confused pair";
    el("spot-value").textContent = `${cap(top.intended)} → ${cap(top.heard)}`;
    el("spot-note").textContent = `${top.count} of ${top.total} (${pct(top.count / top.total)})${top.total < 20 ? " · early signal" : ""}`;
  } else {
    el("spot-title").textContent = "Status";
    el("spot-value").textContent = report.guesses ? "No confusions yet" : "Awaiting players";
    el("spot-note").textContent = report.guesses ? "Every recorded label matched its intended emotion so far." : "Play one round to populate this matrix.";
  }
  const rows = document.querySelector("tbody");
  rows.replaceChildren();
  const readout = el("cell-readout");
  for (const label of emotions) {
    const row = rows.insertRow();
    const title = document.createElement("th");
    title.scope = "row";
    title.textContent = label;
    row.append(title);
    const m = report.matrix[label];
    for (const heard of emotions) {
      const count = m.counts[heard];
      const cell = row.insertCell();
      cell.className = "cell" + (label === heard ? " diag" : "");
      cell.tabIndex = 0;
      cell.textContent = m.n ? count : "—";
      if (m.n && count > 0) {
        cell.style.setProperty("--level", (.14 + .86 * count / m.n).toFixed(3));
      }
      const inspect = () => {
        readout.textContent = m.n
          ? `${cap(label)} → ${cap(heard)}: ${count}/${m.n} (${pct(count / m.n)})${m.n < 20 ? " · early signal" : ""}`
          : `${cap(label)} → ${cap(heard)}: no observations yet`;
      };
      cell.onmouseenter = cell.onfocus = cell.onclick = inspect;
    }
    const nCell = row.insertCell();
    nCell.className = "stat";
    nCell.textContent = m.n;
    const ciCell = row.insertCell();
    ciCell.className = "stat";
    ciCell.textContent = interval(m);
  }
  renderRecall(report.matrix);
  renderBenchCompare(report.matrix, currentKilltest);
  el("empty").textContent = report.guesses ? "* Counts below 20 are early signals." : "No player guesses yet. Play a case to contribute the first three blind labels.";
  el("report").hidden = false;
}

el("copy-summary").onclick = async () => {
  if (!currentReport) return;
  const r = currentReport;
  const solved = r.solved.n ? `${pct(r.solved.hits / r.solved.n)} (${r.solved.hits}/${r.solved.n}, CI ${interval(r.solved)})` : "—";
  const match = r.match.n ? `${pct(r.match.hits / r.match.n)} (${r.match.hits}/${r.match.n}, CI ${interval(r.match)})` : "—";
  const top = (r.top_confusions || [])[0];
  const conf = top ? ` Top confusion: ${cap(top.intended)} → ${cap(top.heard)} (${top.count}/${top.total}, ${pct(top.count / top.total)}).` : "";
  const label = [language, voice].map(field => field.selectedOptions[0].textContent).join(" · ");
  const summary = `Same Words · ${label} (${sampleSize(r)}). Cases solved ${solved}. Emotion match ${match}.${conf} ${location.origin}/report${location.search}`;
  try {
    await navigator.clipboard.writeText(summary);
    if (r !== currentReport) return;
    el("copy-summary").textContent = "Copied!";
    setTimeout(() => { el("copy-summary").textContent = "Copy summary"; }, 1800);
  } catch {
    if (r === currentReport) el("sample").textContent = summary;
  }
};
el("export-json").onclick = () => {
  if (currentReport) download("same-words-report.json", "application/json", JSON.stringify(currentReport, null, 2));
};
el("export-csv").onclick = () => {
  if (!currentReport) return;
  const header = ["intended", ...emotions, "n", "ci_low", "ci_high"].join(",");
  const lines = emotions.map(mood => {
    const m = currentReport.matrix[mood];
    const [lo, hi] = m.interval || ["", ""];
    return [mood, ...emotions.map(h => m.counts[h]), m.n, lo === "" ? "" : lo.toFixed(4), hi === "" ? "" : hi.toFixed(4)].join(",");
  });
  download("same-words-matrix.csv", "text/csv", [header, ...lines].join("\n") + "\n");
};

async function load() {
  const request = ++latest;
  const params = new URLSearchParams();
  if (language.value === "reader") params.set("cohort", "reader");
  else if (language.value) params.set("language", language.value);
  if (voice.value) params.set("speaker", voice.value);
  const path = params.size ? "/report?" + params : "/report";
  history.replaceState(null, "", path + location.hash);
  currentReport = null;
  el("report").hidden = el("traffic-summary").hidden = true;
  el("sample").textContent = "Loading anonymous results…";
  el("cell-readout").textContent = "Tap a cell";
  el("copy-summary").textContent = "Copy summary";
  el("export-json").disabled = el("export-csv").disabled = el("copy-summary").disabled = true;
  try {
    const response = await fetch("/api" + path);
    if (!response.ok) throw Error();
    const data = await response.json();
    if (latest !== request) return;
    if (params.has("cohort") && !data.reader_rounds) throw Error();
    render(data);
  } catch {
    if (latest !== request || currentReport) return;
    el("sample").textContent = "Could not load results. Refresh to retry.";
    el("report").hidden = true;
  }
}
function renderBenchCompare(matrix, kt) {
  const sec = el("bench-compare");
  if (!sec || !kt?.by_delivery || !kt.n) return;
  sec.hidden = false;
  const rows = emotions.map(mood => {
    const live = matrix[mood] || { hits: 0, n: 0 };
    const ctrl = kt.by_delivery[mood] || { correct: 0, n: 0, accuracy: 0 };
    return {
      mood,
      livePct: live.n ? live.hits / live.n : null,
      liveLbl: live.n ? `${pct(live.hits / live.n)} (${live.hits}/${live.n})` : "— (0)",
      ctrlPct: ctrl.n ? ctrl.correct / ctrl.n : 0,
      ctrlLbl: ctrl.n ? `${pct(ctrl.correct / ctrl.n)} (${ctrl.correct}/${ctrl.n})` : "— (0)",
    };
  });
  const worstCtrl = [...rows].sort((a, b) => a.ctrlPct - b.ctrlPct)[0];
  const liveRows = rows.filter(r => r.livePct !== null);
  const worstLive = liveRows.length ? [...liveRows].sort((a, b) => a.livePct - b.livePct)[0] : null;
  el("bench-insight").textContent = worstLive && worstLive.mood === worstCtrl.mood
    ? `Shared bottleneck: ${cap(worstCtrl.mood)} ranks lowest in both datasets (${pct(worstCtrl.ctrlPct)} controlled · ${pct(worstLive.livePct)} live).`
    : `Controlled benchmark (${kt.listeners_completed}/${kt.listeners_expected} listeners, ${kt.n} labels): ${cap(worstCtrl.mood)} scored lowest at ${pct(worstCtrl.ctrlPct)}.`;
  el("bench-bars").replaceChildren(...rows.map(r => {
    const wrap = document.createElement("div");
    wrap.className = "bench-row";
    const name = Object.assign(document.createElement("span"), { className: "name", textContent: r.mood });
    const tracks = document.createElement("div");
    tracks.className = "bench-tracks";
    for (const [cls, val] of [["live", r.livePct], ["ctrl", r.ctrlPct]]) {
      const rail = Object.assign(document.createElement("div"), { className: "bench-rail" });
      rail.append(Object.assign(document.createElement("i"), { className: "chance" }));
      if (val !== null) {
        const fill = Object.assign(document.createElement("span"), { className: "fill " + cls });
        fill.style.width = (val * 100).toFixed(1) + "%";
        rail.append(fill);
      }
      tracks.append(rail);
    }
    const vals = document.createElement("div");
    vals.className = "bench-vals";
    vals.append(
      Object.assign(document.createElement("span"), { textContent: r.liveLbl }),
      Object.assign(document.createElement("small"), { textContent: r.ctrlLbl }),
    );
    wrap.append(name, tracks, vals);
    return wrap;
  }));
}

language.onchange = voice.onchange = load;
load();
cachedFetch("/api/lab", {
  ttlMs: 300000,
  onData: data => {
    currentKilltest = data?.killtest || null;
    if (currentReport) renderBenchCompare(currentReport.matrix, currentKilltest);
  },
}).catch(() => {});
