import { cachedFetch, clearCache, prefetchTabs } from "./select.js?v=15";
prefetchTabs();
const el = id => document.getElementById(id);
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);

const PALETTES = [
  ["#251954", "#6a4cf5", "#d44df0"],
  ["#1d1d24", "#ffffff", "#999999"],
  ["#2b1812", "#ff7a3d", "#ffb995"],
  ["#2d1320", "#ff5577", "#d44df0"],
  ["#0d2233", "#0099ff", "#7cd0ff"],
];
let sort = "score";
let minRounds = 1;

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

function avatarSvg(handle) {
  const h = hash(handle);
  const [bg, c1, c2] = PALETTES[h % PALETTES.length];
  const bars = Array.from({ length: 7 }, (_, i) => {
    const val = 14 + (((h >> (i * 3)) & 7) / 7) * 34;
    const y = (64 - val) / 2;
    return `<rect x="${12 + i * 6.2}" y="${y.toFixed(1)}" width="3.8" height="${val.toFixed(1)}" rx="2" fill="${i % 2 ? c2 : c1}"/>`;
  }).join("");
  const wrap = node("span");
  wrap.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/>${bars}</svg>`;
  return wrap.firstChild;
}

function metricValue(entry) {
  if (sort === "ear") return [entry.ear_pct.toFixed(1) + "%", "Ear accuracy"];
  if (sort === "solved") return [`${entry.solved}/${entry.played}`, "Cases solved"];
  if (sort === "streak") return [String(entry.streak), "Best streak"];
  if (sort === "languages") return [String(entry.languages), "Languages"];
  return [String(entry.points), "pts"];
}

function renderPodium(entries) {
  const slots = [
    ["first", "#1", entries[0]],
    ["second", "#2", entries[1]],
    ["third", "#3", entries[2]],
  ];
  el("podium").replaceChildren(...slots.map(([cls, label, entry]) => {
    const card = node("article", "pod " + cls + (entry ? "" : " empty") + (entry?.is_you ? " is-you" : ""));
    const av = node("div", "pod-avatar");
    card.append(node("span", "pod-rank", label));
    if (!entry) {
      card.append(node("b", "", "Open"), node("small", "", "Play to claim"));
      return card;
    }
    av.append(avatarSvg(entry.handle));
    const [val, sub] = metricValue(entry);
    card.append(av, node("b", "", entry.handle + (entry.is_you ? " · You" : "")), node("strong", "", val), node("span", "tier", entry.tier), node("small", "", `${sub} · ${entry.solved}/${entry.played} · ${entry.languages} lang`));
    return card;
  }));
}

function renderRows(entries) {
  const box = el("board-rows");
  const empty = el("board-empty");
  empty.hidden = entries.length > 0;
  if (!entries.length) { box.replaceChildren(); return; }
  const head = node("div", "lb-row head");
  head.append(
    node("span", "rank-num", "#"),
    node("span", ""),
    node("span", "", "Codename"),
    node("span", "num-col hide-sm", "Solved"),
    node("span", "", "Ear %"),
    node("span", "num-col hide-sm", "Streak"),
    node("span", "num-col", "Score"),
  );
  const rows = entries.map(entry => {
    const row = node("div", "lb-row" + (entry.is_you ? " is-you" : ""));
    const av = node("div", "row-avatar");
    av.append(avatarSvg(entry.handle));
    const handle = node("div", "handle-col");
    handle.append(node("b", "", entry.handle + (entry.is_you ? " · You" : "")), node("small", "", `${entry.tier} · ${entry.languages} lang`));
    const ear = node("div", "ear-bar");
    const bar = node("div");
    const fill = node("i");
    fill.style.width = entry.ear_pct + "%";
    bar.append(fill);
    ear.append(node("span", "", entry.ear_pct.toFixed(0) + "%"), bar);
    row.append(
      node("span", "rank-num", String(entry.rank)),
      av,
      handle,
      node("span", "num-col hide-sm", `${entry.solved}/${entry.played}`),
      ear,
      node("span", "num-col hide-sm", String(entry.streak)),
      node("span", "num-col pts", String(entry.points)),
    );
    return row;
  });
  box.replaceChildren(head, ...rows);
}

function paint(data) {
  el("board-meta").textContent = `${data.ranked_players} ranked · ${data.total_players} total · first guesses only`;
  if (data.your_handle) {
    el("you-handle").textContent = data.your_handle;
    el("you-avatar").replaceChildren(avatarSvg(data.your_handle));
  }
  el("you-rank").textContent = data.you
    ? `#${data.you.rank} · ${data.you.points} pts · ${data.you.tier}`
    : (minRounds > 1 ? `Play ${minRounds}+ rounds to rank` : "Solve 1 round to rank");
  renderPodium(data.entries);
  renderRows(data.entries);
}

async function load(force = false) {
  const params = new URLSearchParams({ sort, min_rounds: String(minRounds), me: session });
  const url = "/api/leaderboard?" + params;
  try {
    await cachedFetch(url, { ttlMs: force ? 0 : 20000, onData: data => paint(data) });
  } catch { /* keep previous frame */ }
}

el("sort-tabs").querySelectorAll("button").forEach(btn => {
  btn.onclick = () => {
    sort = btn.dataset.sort;
    el("sort-tabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(b === btn)));
    load();
  };
});
el("min-tabs").querySelectorAll("button").forEach(btn => {
  btn.onclick = () => {
    minRounds = Number(btn.dataset.min);
    el("min-tabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(b === btn)));
    load();
  };
});
el("reroll").onclick = async () => {
  const btn = el("reroll");
  btn.disabled = true;
  try {
    const res = await fetch("/api/handle/reroll", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session }),
    });
    if (res.ok) {
      clearCache("/api/leaderboard");
      await load(true);
    }
  } finally {
    btn.disabled = false;
  }
};
load();
