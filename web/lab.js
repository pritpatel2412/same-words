import { cachedFetch, prefetchTabs } from "./select.js?v=14";
prefetchTabs();
const el = id => document.getElementById(id);
const pct = v => (v * 100).toFixed(1) + "%";
const MOODS = ["neutral", "happy", "sad", "afraid", "angry"];
const METRICS = [
  ["duration_s", "Duration (s)", v => v.toFixed(2) + " s", false],
  ["pause_ratio", "Pause ratio", v => Math.round(v * 100) + "%", false],
  ["pitch_median_hz", "Pitch median", v => Math.round(v) + " Hz", false],
  ["pitch_range_semitones", "Pitch range", v => v.toFixed(1) + " st", false],
  ["rms_db", "Loudness (dB)", v => v.toFixed(1) + " dB", true],
];

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function renderHero(lab) {
  const p = lab.pipeline;
  if (lab.snapshot_date) {
    const date = el("snapshot-date");
    date.textContent = "Published pipeline evidence · " + lab.snapshot_date;
    date.hidden = false;
  }
  const stats = el("hero-stats");
  const items = p ? [
    [String(p.cases), "Approved cases"],
    [String(p.clips), "Verified WAV clips"],
    [String(p.languages.length), "Indian languages"],
    [p.wer_exact + "/" + p.wer_checked, "Clips at 0.00 WER"],
  ] : [
    ["10", "Target languages"],
    ["≤30%", "Prism non-neutral cap"],
    ["≤0.25", "Saaras WER cap"],
    ["1/3", "Text-only chance"],
  ];
  stats.replaceChildren(...items.map(([val, label]) => {
    const box = node("div", "hstat");
    box.append(node("strong", "", val), node("span", "", label));
    return box;
  }));
}

function renderStages(lab) {
  const p = lab.pipeline;
  const c = lab.calibration;
  const defs = [
    ["01 · Draft", "Sarvam 105B", "Case story & neutral sentence",
      "Generates candidate story + sentence JSON drafts only. Python deterministically assigns culprit, speakers, and delivery rotation with a fixed seed.",
      [["Owner", "105B drafts · Python assigns"], ["Gate G2", "Byte-identical NFC text"], ["Approved cases", p ? String(p.cases) : "—"]]],
    ["02 · Text gate", "Sarvam Prism", "Certifies words carry no emotion",
      "Scores each candidate sentence across neutral, happy, sad, afraid, and angry. Any sentence with a non-neutral probability above 0.30 is rejected so text cannot leak the answer.",
      [["Threshold", "Non-neutral max ≤ 30.0%"], ["Calibration", c ? `${c.neutral_passed}/${c.neutral_total} pass · ${c.emotional_rejected}/${c.emotional_total} reject` : "—"], ["Max in approved", p?.prism_max_emotion != null ? pct(p.prism_max_emotion) : "—"]]],
    ["03 · Perform", "Bulbul TTS", "Renders 3 rotated suspect voices",
      "Performs the exact same NFC sentence with three different speakers and deliveries. Speaker rotation prevents players from solving by voice identity alone.",
      [["Approved clips", p ? String(p.clips) : "—"], ["Languages", p ? String(p.languages.length) : "—"], ["Audio check G4", "1–12 s · not silent/clipped"]]],
    ["04 · Verify", "Saaras v4", "Round-trip word survival check",
      "Transcribes every generated clip back to text and computes Hindi-safe normalized WER so expressive delivery never distorts the spoken words.",
      [["WER cap (G3)", "≤ 0.25"], ["Exact 0.00 WER", p ? `${p.wer_exact} / ${p.wer_checked}` : "—"], ["Worst approved WER", p?.wer_max != null ? p.wer_max.toFixed(3) : "—"]]],
  ];
  const tabs = node("div", "stages");
  const detail = el("stage-detail");
  function select(i) {
    tabs.querySelectorAll(".stage-btn").forEach((b, idx) => b.setAttribute("aria-selected", String(idx === i)));
    const [, title, , desc, pairs] = defs[i];
    const left = node("div");
    left.append(node("h3", "", title), node("p", "", desc));
    const right = node("div", "kv");
    for (const [k, v] of pairs) {
      const row = node("div");
      row.append(node("span", "", k), node("b", "", v));
      right.append(row);
    }
    detail.replaceChildren(left, right);
  }
  defs.forEach(([step, title, sub], i) => {
    const btn = node("button", "stage-btn");
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.append(node("small", "", step), node("b", "", title), node("span", "", sub));
    btn.onclick = () => select(i);
    tabs.append(btn);
  });
  el("stages").replaceWith(tabs);
  tabs.id = "stages";
  tabs.setAttribute("role", "tablist");
  select(1);
}

function renderCalibration(cal) {
  if (!cal) return;
  el("calibration-sec").hidden = false;
  const sum = el("cal-summary");
  sum.replaceChildren(
    node("span", "cal-badge", `Neutral passed: ${cal.neutral_passed} / ${cal.neutral_total}`),
    node("span", "cal-badge", `Emotional rejected: ${cal.emotional_rejected} / ${cal.emotional_total}`),
    node("span", "cal-badge", `Threshold: ${(cal.threshold * 100).toFixed(0)}% non-neutral max`),
  );
  const w = 680, h = 158, padL = 94, padR = 24;
  const sx = v => padL + Math.max(0, Math.min(1, v)) * (w - padL - padR);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const add = (tag, attrs, text) => {
    const s = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, String(v)));
    if (text != null) s.textContent = text;
    svg.append(s);
    return s;
  };
  add("rect", { x: sx(0), y: 18, width: sx(cal.threshold) - sx(0), height: 104, fill: "rgba(34,197,94,0.06)", rx: 8 });
  add("rect", { x: sx(cal.threshold), y: 18, width: sx(1) - sx(cal.threshold), height: 104, fill: "rgba(106,76,245,0.08)", rx: 8 });
  add("text", { x: (sx(0) + sx(cal.threshold)) / 2, y: 13, fill: "#22c55e", "font-size": 10, "text-anchor": "middle" }, "PASS ≤ 30%");
  add("text", { x: (sx(cal.threshold) + sx(1)) / 2, y: 13, fill: "#9f87ff", "font-size": 10, "text-anchor": "middle" }, "REJECT > 30%");
  for (const tick of [0, 0.3, 0.5, 0.75, 1]) {
    const x = sx(tick);
    add("line", { x1: x, x2: x, y1: 18, y2: 122, stroke: tick === cal.threshold ? "#09f" : "#232323", "stroke-dasharray": tick === cal.threshold ? "4 4" : "0", "stroke-width": tick === cal.threshold ? 1.5 : 1 });
    add("text", { x, y: 142, fill: tick === cal.threshold ? "#09f" : "#888", "font-size": 11, "text-anchor": "middle" }, Math.round(tick * 100) + "%");
  }
  add("text", { x: 8, y: 54, fill: "#fff", "font-size": 12 }, "Neutral");
  add("text", { x: 8, y: 98, fill: "#999", "font-size": 12 }, "Emotional");
  const inspector = el("cal-inspector");
  cal.rows.forEach((row, idx) => {
    const cy = (row.group === "neutral" ? 50 : 94) + ((idx % 3) - 1) * 7;
    const dot = add("circle", {
      class: "cal-dot", cx: sx(row.max_emotion), cy, r: 6.5, tabindex: 0,
      fill: row.group === "neutral" ? "#ffffff" : "#6a4cf5",
      stroke: "#090909", "stroke-width": 1.5,
    });
    const inspect = () => {
      const scores = MOODS.filter(m => m in row.scores).map(m => `${m}: ${pct(row.scores[m])}`).join(" · ");
      const label = row.sentence ? `“${row.sentence}”` : `Example ${idx + 1}`;
      inspector.replaceChildren(
        node("strong", "", `${label} · ${row.group} · ${row.passed ? "passed" : "rejected"}`),
        document.createElement("br"),
        document.createTextNode(`Max non-neutral: ${pct(row.max_emotion)} | ${scores}`),
      );
    };
    dot.addEventListener("mouseenter", inspect);
    dot.addEventListener("focus", inspect);
    dot.addEventListener("click", inspect);
  });
  el("cal-chart").replaceChildren(svg);
}

function renderAcoustics(pipeline) {
  if (!pipeline?.acoustics) return;
  el("acoustics-sec").hidden = false;
  const tabs = el("metric-tabs");
  const bars = el("ac-bars");
  function show(idx) {
    tabs.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
    const [key, , fmt, shift] = METRICS[idx];
    const entries = MOODS.map(m => [m, pipeline.acoustics[m]?.[key], pipeline.acoustics[m]?.n || 0]).filter(([, v]) => typeof v === "number");
    const min = shift ? Math.min(...entries.map(([, v]) => v), -30) : 0;
    const max = shift ? Math.max(...entries.map(([, v]) => v), min + 1) : Math.max(...entries.map(([, v]) => v), 0.01);
    bars.replaceChildren(...entries.map(([mood, val, n]) => {
      const row = node("div", "lab-bar");
      const track = node("div", "track");
      const fill = node("span", "fill");
      fill.style.width = Math.max(4, Math.min(100, ((val - min) / (max - min)) * 100)) + "%";
      track.append(fill);
      row.append(node("span", "name", mood), track, node("span", "val", `${fmt(val)} (n=${n})`));
      return row;
    }));
  }
  tabs.replaceChildren(...METRICS.map(([, label], idx) => {
    const btn = node("button", "", label);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.onclick = () => show(idx);
    return btn;
  }));
  show(0);
}

function renderKilltest(kt) {
  if (!kt) return;
  el("killtest-card").hidden = false;
  const r = 34, c = 2 * Math.PI * r, acc = kt.accuracy || 0;
  el("kt-ring").innerHTML = `<svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="${r}" fill="none" stroke="rgba(9,9,9,0.35)" stroke-width="8"/><circle cx="44" cy="44" r="${r}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(acc * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/><text x="44" y="49" fill="#fff" font-size="16" font-weight="600" text-anchor="middle">${kt.n ? Math.round(acc * 100) + "%" : "—"}</text></svg>`;
  el("kt-score").textContent = kt.n ? `${kt.correct} / ${kt.n}` : "Pending";
  el("kt-meta").textContent = `${kt.listeners_completed}/${kt.listeners_expected} listeners · ${kt.decision}`;
  const bars = el("kt-bars");
  bars.replaceChildren(...MOODS.map(mood => {
    const d = kt.by_delivery?.[mood];
    const row = node("div", "kt-row");
    const track = node("div", "track");
    const fill = node("span", "fill");
    fill.style.width = d?.n ? (d.accuracy * 100).toFixed(1) + "%" : "0%";
    track.append(fill);
    row.append(node("span", "", mood), track, node("span", "", d?.n ? `${d.correct}/${d.n}` : "—"));
    return row;
  }));
}

function renderChance(lab, report) {
  const wrap = el("chance-compare");
  const rows = [
    ["Random guess (one of three)", lab.chance.accuse, true, "33.3% chance"],
    ["Live players (case solved)", report?.solved?.n ? report.solved.hits / report.solved.n : 0, false,
      report?.solved?.n ? `${pct(report.solved.hits / report.solved.n)} (n=${report.solved.n})` : "0 guesses yet"],
  ];
  wrap.replaceChildren(...rows.map(([label, ratio, dim, text]) => {
    const row = node("div", "cc-row");
    const head = node("div");
    head.append(node("span", "", label), node("span", "", text));
    const track = node("div", "track");
    const fill = node("span", "fill" + (dim ? " dim" : ""));
    fill.style.width = (ratio * 100).toFixed(1) + "%";
    track.append(fill);
    row.append(head, track);
    return row;
  }));
}

let latestLab = null, latestReport = null;
cachedFetch("/api/lab", {
  ttlMs: 300000,
  onData: data => {
    latestLab = data;
    renderHero(data);
    renderStages(data);
    renderCalibration(data.calibration);
    renderAcoustics(data.pipeline);
    renderKilltest(data.killtest);
    renderChance(data, latestReport);
  },
}).catch(() => {});
cachedFetch("/api/report", {
  ttlMs: 20000,
  onData: data => {
    latestReport = data;
    if (latestLab) renderChance(latestLab, data);
  },
}).catch(() => {});
