import { prefetchTabs } from "./select.js?v=17";
import { initCreate } from "./duel-creator.js?v=1";
import { openResults, ownerToken, renderOwned, renderStats } from "./duel-owner.js?v=1";

prefetchTabs();
const el = id => document.getElementById(id);
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);
const params = new URLSearchParams(location.search);
const activeId = params.get("id");
const MOOD_LABELS = { neutral: "Neutral", happy: "Happy", sad: "Sad", afraid: "Afraid", angry: "Angry" };

// Magnetic cursor-tracking glare on .fx-card
document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  const card = e.target.closest?.(".fx-card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", e.clientX - r.left + "px");
  card.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });

// ---------------- FRIEND BLIND ARENA ----------------
const tags = { A: "", B: "" };
let humanPick = "";
function syncVote() {
  el("vote-duel").disabled = !(tags.A && tags.B && humanPick);
}
async function initArena(id, preview) {
  el("create-view").hidden = true;
  el("play-view").hidden = false;
  el("duel-heading").innerHTML = "Human or AI?<br>Listen closely.";
  el("duel-sub").textContent = "Tag each emotion and spot the real voice.";
  const res = await fetch(`/api/duel/${encodeURIComponent(id)}`);
  if (!res.ok) { el("play-status").textContent = "This duel expired or was deleted."; return; }
  const duel = await res.json();
  renderStats(duel.stats);
  el("arena-sentence").textContent = `“${duel.sentence}”`;
  el("arena-sentence").lang = "hi";
  if (preview) {
    el("pick-bar").hidden = true;
    el("duel-heading").textContent = "Blind preview";
    el("duel-sub").textContent = "Listen without adding a vote to your own duel.";
    const back = el("new-duel-cta");
    back.href = "/duel?id=" + encodeURIComponent(id);
    back.textContent = "My results";
  }
  for (const side of ["A", "B"]) {
    const audio = el("audio-" + side);
    audio.src = side === "A" ? duel.clip_a_url : duel.clip_b_url;
    const play = el("play-" + side);
    play.onclick = () => {
      const other = el("audio-" + (side === "A" ? "B" : "A"));
      other.pause(); el("play-" + (side === "A" ? "B" : "A")).classList.remove("playing");
      if (audio.paused) { audio.currentTime = 0; audio.play(); play.classList.add("playing"); }
      else { audio.pause(); play.classList.remove("playing"); }
    };
    audio.onended = () => play.classList.remove("playing");
    if (preview) {
      el("tags-" + side).previousElementSibling.hidden = true;
      continue;
    }
    el("tags-" + side).replaceChildren(...Object.keys(MOOD_LABELS).map(m => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = MOOD_LABELS[m]; b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        tags[side] = m;
        el("tags-" + side).querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        syncVote();
      };
      return b;
    }));
  }
  if (preview) return;
  for (const side of ["A", "B"]) {
    el("pick-" + side).onclick = () => {
      humanPick = side;
      el("pick-A").setAttribute("aria-pressed", String(side === "A"));
      el("pick-B").setAttribute("aria-pressed", String(side === "B"));
      syncVote();
    };
  }
  el("vote-duel").onclick = async () => {
    el("vote-duel").disabled = true;
    const vres = await fetch(`/api/duel/${encodeURIComponent(id)}/vote`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session, tags, human_pick: humanPick }),
    });
    const rev = await vres.json();
    if (!vres.ok) { el("play-status").textContent = rev.detail || "Could not submit."; syncVote(); return; }
    renderStats(rev.stats);
    for (const side of ["A", "B"]) {
      const isHuman = side === rev.human_side;
      const badge = el("badge-" + side);
      badge.textContent = isHuman ? "HUMAN" : "AI · BULBUL";
      badge.className = "badge-slot " + (isHuman ? "human" : "ai");
      el("card-" + side).classList.add("revealed");
    }
    el("pick-bar").hidden = true;
    el("duel-reveal").hidden = false;
    el("rev-title").textContent = rev.spotted_human ? "You spotted the human." : "Bulbul fooled you.";
    el("rev-sub").textContent = `Target emotion: ${MOOD_LABELS[rev.emotion]} · Human heard: ${rev.human_hit ? "✓" : "✗"} · AI heard: ${rev.ai_hit ? "✓" : "✗"}`;
  };
}

renderOwned();
const token = ownerToken(activeId);
if (!activeId) initCreate(MOOD_LABELS);
else if (token && !params.has("preview")) openResults(activeId, token);
else initArena(activeId, Boolean(token));
