// The private results capability stays on the creating browser. Only the
// public duel id is copied to friends or displayed in the saved list.
const el = id => document.getElementById(id);
const key = "sw-duels";
const path = id => "/duel?id=" + encodeURIComponent(id);

function saved() {
  try {
    const entries = JSON.parse(localStorage.getItem(key) || "{}");
    return new Map(Object.entries(entries).filter(([id, token]) =>
      /^[a-zA-Z0-9]{11}$/.test(id) && typeof token === "string" && token.length > 0));
  } catch { return new Map(); }
}

export function ownerToken(id) {
  return saved().get(id);
}

function store(id, token) {
  const entries = saved();
  if (token) entries.set(id, token);
  else entries.delete(id);
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(entries)));
    renderOwned();
    return true;
  } catch { return false; }
}

export function renderOwned() {
  const ids = [...saved().keys()].reverse();
  el("owned-bar").hidden = !ids.length;
  el("owned-list").replaceChildren(...ids.map(id => {
    const a = document.createElement("a");
    a.className = "pill";
    a.href = path(id);
    a.textContent = "Results · " + id.slice(-5);
    return a;
  }));
}

export function renderStats(stats) {
  const scope = el("share-view").hidden ? "All duels" : "This duel";
  const early = stats.human.n && stats.human.early ? " · Early signal" : "";
  el("stat-scope").textContent = "Emotion matches · " + scope + early;
  for (const [side, metric] of [["human", stats.human], ["ai", stats.bulbul]]) {
    const { hits, n } = metric;
    el("st-" + side).textContent = n ? Math.round(100 * hits / n) + "%" : "—";
    el("st-" + side + "-n").textContent = n ? hits + " of " + n : "No votes yet";
  }
}

export function openResults(id, token, created = false) {
  const api = "/api/duel/" + encodeURIComponent(id);
  const options = { headers: { "X-Delete-Token": token }, cache: "no-store", redirect: "error" };
  const refresh = el("refresh-duel"), remove = el("delete-duel");
  const title = el("results-title"), note = el("results-note"), message = el("share-msg");
  if (created) {
    if (store(id, token)) history.replaceState(null, "", path(id));
    else el("owner-hint").textContent = "This browser could not save your controls. Keep this tab open to delete the clips.";
  }
  el("create-view").hidden = true;
  el("share-view").hidden = false;
  el("duel-heading").textContent = "Did they hear it?";
  el("duel-sub").textContent = "Each vote can match the emotion in both clips, one clip or neither.";
  el("duel-stats").hidden = true;
  const url = location.origin + path(id);
  el("share-link").textContent = url;
  el("open-duel").href = path(id) + "&preview=1";
  el("open-duel").hidden = !ownerToken(id);
  el("copy-duel").onclick = async () => {
    try { await navigator.clipboard.writeText(url); message.textContent = "Blind link copied."; }
    catch { message.textContent = "Select and copy the link above."; }
  };

  function close(reason) {
    store(id, null);
    for (const name of ["owner-actions", "share-row", "owner-hint", "duel-stats"]) el(name).hidden = true;
    el("duel-heading").textContent = "Duel closed";
    el("duel-sub").textContent = "You can start a new duel at any time.";
    title.textContent = reason;
    note.textContent = message.textContent = "";
  }

  async function request(deleting = false) {
    refresh.disabled = remove.disabled = true;
    message.textContent = deleting ? "Deleting…" : "Updating results…";
    try {
      const res = await fetch(deleting ? api : api + "/results",
        { ...options, method: deleting ? "DELETE" : "GET" });
      if (res.status === 404) {
        if ((await res.json()).detail === "Duel not found or expired.") return close("This duel expired or was deleted.");
        throw new Error();
      }
      if (res.status === 403) {
        title.textContent = "Creator access unavailable";
        message.textContent = "Open this duel in the browser that created it.";
        return;
      }
      if (!res.ok) throw new Error();
      if (deleting) return close("Both clips and the votes were deleted.");
      const stats = await res.json();
      renderStats(stats);
      el("duel-stats").hidden = false;
      const { hits, n } = stats.spotted_human;
      title.textContent = n ? hits + " of " + n + " spotted the human." : "Waiting for the first vote.";
      note.textContent = n
        ? "The scores above measure emotion. Spotting the human is a separate guess."
        : "Send a friend the blind link. They’ll tag both voices and guess which is yours.";
      message.textContent = n ? "One vote per browser session." : "";
    } catch {
      if (!deleting && el("duel-stats").hidden) title.textContent = "Results unavailable";
      message.textContent = deleting ? "Deletion could not be confirmed. Refresh to check." : "Could not refresh. Try again.";
    } finally { refresh.disabled = remove.disabled = false; }
  }
  refresh.onclick = () => request();
  remove.onclick = () => {
    if (confirm("Permanently delete both recordings and all votes for this duel?")) request(true);
  };
  request();
}
