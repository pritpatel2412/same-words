import { cachedFetch, prefetchTabs } from "./select.js?v=15";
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
    [p.wer_exact + "/" + p.wer_checked, "Clips with 0% word error rate"],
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
      [["Word error limit (G3)", "≤ 25%"], ["0% word error rate", p ? `${p.wer_exact} / ${p.wer_checked}` : "—"], ["Highest approved WER", p?.wer_max != null ? (p.wer_max * 100).toFixed(1) + "%" : "—"]]],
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
  const w = 680, h = 256, padL = 94, padR = 24;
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
  add("rect", { x: sx(0), y: 18, width: sx(cal.threshold) - sx(0), height: 212, fill: "rgba(34,197,94,0.06)", rx: 8 });
  add("rect", { x: sx(cal.threshold), y: 18, width: sx(1) - sx(cal.threshold), height: 212, fill: "rgba(106,76,245,0.08)", rx: 8 });
  add("line", { x1: padL, x2: w - padR, y1: 146, y2: 146, stroke: "#1f1f1f", "stroke-width": 1 });
  add("text", { x: (sx(0) + sx(cal.threshold)) / 2, y: 13, fill: "#22c55e", "font-size": 10, "text-anchor": "middle" }, "PASS ≤ 30%");
  add("text", { x: (sx(cal.threshold) + sx(1)) / 2, y: 13, fill: "#9f87ff", "font-size": 10, "text-anchor": "middle" }, "REJECT > 30%");
  for (const tick of [0, 0.3, 0.5, 0.75, 1]) {
    const x = sx(tick);
    add("line", { x1: x, x2: x, y1: 18, y2: 230, stroke: tick === cal.threshold ? "#09f" : "#232323", "stroke-dasharray": tick === cal.threshold ? "4 4" : "0", "stroke-width": tick === cal.threshold ? 1.5 : 1 });
    add("text", { x, y: 248, fill: tick === cal.threshold ? "#09f" : "#888", "font-size": 11, "text-anchor": "middle" }, Math.round(tick * 100) + "%");
  }
  add("text", { x: 8, y: 84, fill: "#fff", "font-size": 12 }, "Neutral");
  add("text", { x: 8, y: 190, fill: "#999", "font-size": 12 }, "Emotional");
  const inspector = el("cal-inspector");
  const placed = [];
  const offsets = Array.from({ length: 21 }, (_, k) => k === 0 ? 0 : (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6);
  const minDist = 11.5;
  const rows = cal.rows.map((row, idx) => ({ row, idx })).sort((a, b) => a.row.max_emotion - b.row.max_emotion);
  rows.forEach(({ row, idx }) => {
    const x = sx(row.max_emotion);
    const base = row.group === "neutral" ? 79 : 186;
    const minY = row.group === "neutral" ? 25 : 154;
    const maxY = row.group === "neutral" ? 139 : 222;
    let cy = base;
    let bestClear = -1;
    for (const dy of offsets) {
      const y = base + dy;
      if (y < minY || y > maxY) continue;
      const clear = placed.reduce((m, p) => Math.min(m, Math.hypot(x - p.x, y - p.y)), Infinity);
      if (clear >= minDist) { cy = y; break; }
      if (clear > bestClear) { bestClear = clear; cy = y; }
    }
    placed.push({ x, y: cy });
    const dot = add("circle", {
      class: "cal-dot", cx: x, cy, r: 4.5, tabindex: 0,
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
    const [key, , fmt] = METRICS[idx];
    const entries = MOODS.map(m => [m, pipeline.acoustics[m]?.[key], pipeline.acoustics[m]?.n || 0]).filter(([, v]) => typeof v === "number");
    const vals = entries.map(([, v]) => v);
    const { min, max, ticks } = metricScale(key, vals);
    const tickPct = t => ((t - min) / (max - min)) * 100;
    const grid = node("div", "ac-bar-rows");
    grid.append(...entries.map(([mood, val, n]) => {
      const row = node("div", "lab-bar");
      const track = node("div", "track");
      for (const tk of ticks) {
        const mark = node("i", "tick-line");
        mark.style.left = tickPct(tk) + "%";
        track.append(mark);
      }
      const fill = node("span", "fill");
      fill.style.width = Math.max(0, Math.min(100, tickPct(val))) + "%";
      track.append(fill);
      row.append(node("span", "name", mood), track, node("span", "val", `${fmt(val)} (n=${n})`));
      return row;
    }));
    const axis = node("div", "ac-axis");
    const scale = node("div", "ac-scale");
    ticks.forEach(tk => {
      const lbl = node("span", "", fmtTick(key, tk));
      lbl.style.left = tickPct(tk) + "%";
      scale.append(lbl);
    });
    axis.append(node("span"), scale, node("span"));
    bars.replaceChildren(grid, axis);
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

function metricScale(key, vals) {
  if (key === "rms_db") {
    const min = Math.floor(Math.min(...vals, -30) / 10) * 10;
    const max = Math.ceil(Math.max(...vals, 0) / 10) * 10;
    const step = (max - min) / 3;
    return { min, max, ticks: [min, min + step, min + step * 2, max] };
  }
  const unit = { duration_s: 1, pause_ratio: 0.05, pitch_median_hz: 100, pitch_range_semitones: 5 }[key] || 1;
  const max = Math.ceil(Math.max(...vals, 0.01) / unit) * unit;
  const steps = Math.max(2, Math.min(4, Math.round(max / unit)));
  return { min: 0, max, ticks: Array.from({ length: steps + 1 }, (_, i) => (max * i) / steps) };
}
function fmtTick(key, t) {
  if (key === "pause_ratio") return Math.round(t * 100) + "%";
  if (key === "duration_s") return Number(t.toFixed(1)) + " s";
  if (key === "pitch_median_hz") return Math.round(t) + " Hz";
  if (key === "pitch_range_semitones") return Math.round(t) + " st";
  return Math.round(t) + " dB";
}

function renderKilltest(kt) {
  if (!kt) return;
  el("killtest-card").hidden = false;
  if (el("kt-eyebrow")) {
    const done = kt.listeners_completed >= kt.listeners_expected;
    el("kt-eyebrow").textContent = done ? "Validation benchmark: Complete" : "Validation benchmark: Pending";
  }
  const r = 34, c = 2 * Math.PI * r, acc = kt.accuracy || 0;
  el("kt-ring").innerHTML = `<svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="${r}" fill="none" stroke="var(--lift)" stroke-width="8"/><circle cx="44" cy="44" r="${r}" fill="none" stroke="#6a4cf5" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(acc * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/><text x="44" y="49" fill="#fff" font-size="16" font-weight="600" text-anchor="middle">${kt.n ? Math.round(acc * 100) + "%" : "—"}</text></svg>`;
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

function renderFindings(lab) {
  const box = el("findings-strip");
  if (!box) return;
  const items = [];
  const rows = lab.calibration?.rows || [];
  const nMax = Math.max(...rows.filter(r => r.group === "neutral").map(r => r.max_emotion), 0);
  const eMin = Math.min(...rows.filter(r => r.group === "emotional").map(r => r.max_emotion), 1);
  if (rows.length) {
    items.push([((eMin - nMax) * 100).toFixed(1) + " pt", "Prism neutrality gap", "Neutral vs. emotional test lines cleanly separated."]);
  }
  const ac = lab.pipeline?.acoustics;
  if (ac) {
    const dbVals = MOODS.map(m => ac[m]?.rms_db).filter(v => typeof v === "number");
    if (dbVals.length) {
      const span = (Math.max(...dbVals) - Math.min(...dbVals)).toFixed(2);
      items.push([span + " dB", "Loudness spread", "All 5 emotions sit nearly equal in volume."]);
    }
  }
  const kt = lab.killtest;
  if (kt?.by_delivery && kt.n) {
    const sorted = MOODS.map(m => [m, kt.by_delivery[m]]).filter(([, d]) => d?.n).sort((a, b) => a[1].accuracy - b[1].accuracy);
    if (sorted.length) {
      const [mood, d] = sorted[0];
      items.push([`${d.correct}/${d.n} (${pct(d.accuracy)})`, `Lowest: ${mood}`, `Completed ${kt.listeners_completed}/${kt.listeners_expected} listener blind test (${kt.decision}).`]);
    }
  }
  if (!items.length) return;
  box.replaceChildren(...items.map(([big, title, sub]) => {
    const card = node("div", "finding-pill");
    card.append(node("small", "", title), node("strong", "", big), node("span", "", sub));
    return card;
  }));
  box.hidden = false;
}

cachedFetch("/api/lab", {
  ttlMs: 300000,
  onData: data => {
    renderHero(data);
    renderFindings(data);
    renderStages(data);
    renderCalibration(data.calibration);
    renderAcoustics(data.pipeline);
    renderKilltest(data.killtest);
  },
}).catch(() => {});
