import { t } from "./locale.js?v=10";

const MOODS = ["neutral", "happy", "sad", "afraid", "angry"];
const FEATURES = [
  ["duration_s", () => t("अवधि", "Duration", "સમય"), v => v.toFixed(2) + " s", false],
  ["pause_ratio", () => t("विराम", "Pauses", "વિરામ"), v => Math.round(v * 100) + "%", false],
  ["pitch_range_semitones", () => t("स्वर विस्तार", "Pitch range", "સૂર વિસ્તાર"), v => v.toFixed(1) + " st", false],
  ["rms_db", () => t("तीव्रता", "Loudness", "તીવ્રતા"), v => v.toFixed(1) + " dB", true],
];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function renderPrism(prism, labels) {
  const wrap = el("div");
  for (const mood of MOODS) {
    const val = Number(prism[mood] ?? 0);
    const row = el("div", "bar-row");
    const track = el("div", "bar-track");
    const fill = el("span", "bar-fill" + (mood === "neutral" ? "" : " muted"));
    fill.style.width = Math.max(1.5, Math.min(100, val * 100)) + "%";
    track.append(fill);
    if (mood !== "neutral") track.append(el("span", "cap"));
    row.append(el("span", "", labels[mood] || mood), track, el("span", "", (val * 100).toFixed(1) + "%"));
    wrap.append(row);
  }
  const nonNeutral = Math.max(...MOODS.slice(1).map(m => Number(prism[m] ?? 0))) * 100;
  wrap.append(el("p", "proof-note", t(
    "गैर-तटस्थ अधिकतम " + nonNeutral.toFixed(1) + "% (सीमा 30%)। नीली रेखा 30% सीमा दिखाती है।",
    "Highest non-neutral score: " + nonNeutral.toFixed(1) + "% (limit 30%). Blue tick marks the 30% cap.",
    "બિન-તટસ્થ મહત્તમ " + nonNeutral.toFixed(1) + "% (મર્યાદા 30%). વાદળી રેખા 30% મર્યાદા બતાવે છે."
  )));
  return wrap;
}

function renderAcoustics(acoustics, culprit) {
  const wrap = el("div");
  const ids = ["A", "B", "C"].filter(id => acoustics[id]);
  for (const [key, labelFn, fmt, shiftDb] of FEATURES) {
    const values = ids.map(id => acoustics[id][key]).filter(v => typeof v === "number");
    if (!values.length) continue;
    const min = shiftDb ? Math.min(...values, -30) : 0;
    const max = shiftDb ? Math.max(...values, min + 1) : Math.max(...values, 0.01);
    const group = el("div", "ac-group");
    group.append(el("div", "ac-title", labelFn()));
    for (const id of ids) {
      const val = acoustics[id][key];
      if (typeof val !== "number") continue;
      const pct = Math.max(4, Math.min(100, ((val - min) / (max - min)) * 100));
      const row = el("div", "ac-row");
      const track = el("div", "bar-track");
      const fill = el("span", "bar-fill" + (id === culprit ? "" : " muted"));
      fill.style.width = pct + "%";
      track.append(fill);
      row.append(el("strong", "", id), track, el("span", "", fmt(val)));
      group.append(row);
    }
    wrap.append(group);
  }
  wrap.append(el("p", "proof-note", t(
    "ध्वनि माप सिर्फ़ यह बताते हैं कि आवाज़ें अलग हैं, यह नहीं कि सुनने वाले भाव पहचान पाए।",
    "Acoustic features show the clips differ physically — not that humans hear the emotion.",
    "ધ્વનિ માપ માત્ર બતાવે છે કે અવાજો જુદા છે, તે નહીં કે લોકો ભાવ ઓળખી શક્યા."
  )));
  return wrap;
}

export function buildProofBox(result, labels) {
  const hasPrism = Boolean(result.prism);
  const hasAcoustics = Boolean(result.acoustics);
  if (!hasPrism && !hasAcoustics) return null;
  const box = el("div", "proof-box");
  const tabs = el("div", "proof-tabs");
  tabs.setAttribute("role", "tablist");
  const body = el("div");
  const entries = [];
  if (hasPrism) entries.push(["prism", t("पाठ जांच", "Text gate", "લખાણ ચકાસણી"), () => renderPrism(result.prism, labels)]);
  if (hasAcoustics) entries.push(["audio", t("ध्वनि तुलना", "Audio diff", "ધ્વનિ તુલના"), () => renderAcoustics(result.acoustics, result.culprit)]);
  function activate(index) {
    tabs.querySelectorAll("button").forEach((btn, i) => btn.setAttribute("aria-selected", String(i === index)));
    body.replaceChildren(entries[index][2]());
  }
  entries.forEach(([, text], i) => {
    const btn = el("button", "", text);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.onclick = () => activate(i);
    tabs.append(btn);
  });
  box.append(tabs, body);
  activate(0);
  return box;
}
