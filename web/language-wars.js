import { languages } from "./locale.js?v=15";
import { cachedFetch, playHref, prefetchTabs } from "./select.js?v=15";

prefetchTabs();
const el = id => document.getElementById(id);
const pct = value => (value * 100).toFixed(1) + "%";
const PALETTES = [
  ["#251954", "#6a4cf5", "#d44df0"],
  ["#2b1812", "#ff7a3d", "#ffb995"],
  ["#0d2233", "#0099ff", "#7cd0ff"],
  ["#2d1320", "#ff5577", "#d44df0"],
  ["#1d1d24", "#ffffff", "#999999"],
];
let mode = "rate";
let latestData = null;

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function emblem(lang) {
  const h = hash(lang);
  const [bg, c1, c2] = PALETTES[h % PALETTES.length];
  const bars = Array.from({ length: 5 }, (_, i) => {
    const val = 14 + (((h >> (i * 4)) & 7) / 7) * 28;
    const y = (64 - val) / 2;
    return `<rect x="${16 + i * 7.2}" y="${y.toFixed(1)}" width="4.2" height="${val.toFixed(1)}" rx="2" fill="${i % 2 ? c2 : c1}"/>`;
  }).join("");
  const box = node("div", "team-avatar");
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/>${bars}</svg>`;
  return box;
}

function teamRow(team, minGuesses) {
  const [native, english] = languages[team.language] || [team.language, team.language];
  const { hits, n, interval } = team.solve;
  const rate = n ? hits / n : 0;
  const ranked = team.rank !== null;
  const row = node("li", "war-team" + (team.rank === 1 ? " first" : ""));
  const rank = node("span", "team-rank", ranked ? String(team.rank) : "—");
  rank.setAttribute("aria-label", ranked ? "Rank " + team.rank : "Unranked");

  const name = node("div", "team-name");
  const script = node("strong", "", native);
  script.lang = team.language;
  name.append(script, node("small", "", english));

  const barWrap = node("div", "team-bar-wrap");
  const bar = node("div", "team-bar");
  const fill = node("span", "fill" + (ranked ? "" : " pending"));
  fill.style.width = n ? (rate * 100).toFixed(1) + "%" : "0%";
  bar.append(fill, node("i", "tick"));
  const meta = node("div", "team-bar-meta");
  meta.append(
    node("span", "", n ? `${hits}/${n} solved (${pct(rate)})` : `0/${minGuesses} to rank`),
    node("span", "", interval ? `CI ${interval.map(pct).join("–")}` : (n ? `${Math.max(0, minGuesses - n)} more to rank` : "33.3% chance")),
  );
  barWrap.append(bar, meta);

  const right = node("div", "team-rate");
  right.append(node("strong", "", n ? pct(rate) : "—"), node("small", "", ranked ? `n=${n}` : `${n}/${minGuesses}`));

  const play = node("a", "pill team-play", "Play");
  play.href = playHref("play=" + encodeURIComponent(team.case_id)) + "#language-wars";
  play.setAttribute("aria-label", "Play the park-bench case in " + english);
  row.append(rank, emblem(team.language), name, barWrap, right, play);
  return row;
}

function render(data) {
  latestData = data;
  const totalGuesses = data.teams.reduce((sum, t) => sum + t.solve.n, 0);
  const rankedCount = data.teams.filter(t => t.rank !== null).length;
  el("lw-kpis").replaceChildren(
    ...[
      [String(data.teams.length), "Languages"],
      [String(totalGuesses), "First guesses"],
      [String(rankedCount), "Ranked teams"],
      [String(data.min_guesses), "Guesses to rank"],
    ].map(([v, l]) => {
      const box = node("div", "lw-kpi");
      box.append(node("strong", "", v), node("span", "", l));
      return box;
    }),
  );
  const leader = data.teams.find(t => t.rank === 1);
  if (leader) {
    const [native, eng] = languages[leader.language] || [leader.language, leader.language];
    el("leader-name").textContent = `${native} · ${eng}`;
    el("leader-meta").textContent = `${leader.solve.hits}/${leader.solve.n} solved (${pct(leader.solve.hits / leader.solve.n)})`;
  } else {
    el("leader-name").textContent = "Wide open";
    el("leader-meta").textContent = `First team to ${data.min_guesses} guesses claims #1.`;
  }
  const sorted = [...data.teams].sort((a, b) => {
    if (mode === "plays") return b.solve.n - a.solve.n || b.solve.hits - a.solve.hits || a.language.localeCompare(b.language);
    return 0;
  });
  el("wars-teams").replaceChildren(...sorted.map(t => teamRow(t, data.min_guesses)));
  el("wars-status").textContent = `${totalGuesses} ${totalGuesses === 1 ? "first guess" : "first guesses"}`;
  el("wars-method").textContent = `Each team plays the park-bench mystery in a different spoken language. First verdict per language counts. Ranked after ${data.min_guesses} guesses. Blue tick = 33.3% random chance.`;
}

el("lw-sort").querySelectorAll("button").forEach(btn => {
  btn.onclick = () => {
    mode = btn.dataset.sort;
    el("lw-sort").querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(b === btn)));
    if (latestData) render(latestData);
  };
});

cachedFetch("/api/language-wars", {
  ttlMs: 15000,
  onData: data => render(data),
}).catch(() => {
  el("wars-status").textContent = "Standings unavailable. Refresh to retry.";
});
