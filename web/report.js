import { languages } from "./locale.js";
const el = id => document.getElementById(id);
const voice = el("voice");
const language = el("language");
const pct = n => (100 * n).toFixed(1) + "%";
const interval = m => m.interval ? m.interval.map(pct).join(" – ") : "—";
const emotions = ["neutral", "happy", "sad", "afraid", "angry"];
let latest = 0;

function render(report) {
  for (const lang of report.languages) {
    if (![...language.options].some(o => o.value === lang)) {
      language.add(new Option(languages[lang]?.[1] || lang, lang));
    }
  }
  const sessions = report.players + (report.players === 1 ? " session" : " sessions");
  el("sample").textContent = sessions + " · " + report.guesses + (report.guesses === 1 ? " first guess" : " first guesses");
  for (const name of ["solved", "match"]) {
    const m = report[name];
    el(name).textContent = m.n ? pct(m.hits / m.n) : "—";
    el(name + "-ci").textContent = m.hits + " / " + m.n + " · 95% CI " + interval(m);
  }
  const rows = document.querySelector("tbody");
  rows.replaceChildren();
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
      cell.textContent = m.n ? count : "—";
      if (m.n && count > 0) {
        cell.style.setProperty("--level", (.13 + .87 * count / m.n).toFixed(3));
        cell.title = label + " → " + heard + ", " + count + " of " + m.n;
      }
      if (count < 20 && m.n) cell.setAttribute("aria-label", count + ", early signal");
    }
    row.insertCell().textContent = m.n;
    row.insertCell().textContent = interval(m);
  }
  el("empty").textContent = report.guesses ? "Counts below 20 are early signals." : "No player guesses yet. Play a case to contribute the first three labels.";
  el("report").hidden = false;
}

async function load() {
  const request = ++latest;
  const params = new URLSearchParams();
  if (voice.value) params.set("speaker", voice.value);
  if (language.value) params.set("language", language.value);
  try {
    const response = await fetch("/api/report?" + params, {cache: "no-store"});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (latest === request) render(data);
  } catch {
    if (latest !== request) return;
    el("sample").textContent = "Could not load results. Refresh to retry.";
    el("report").hidden = true;
  }
}
language.onchange = voice.onchange = load;
load();
