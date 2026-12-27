import { prefetchTabs } from "./select.js?v=17";
import { initCreate } from "./duel-creator.js?v=3";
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
const sides = ["A", "B"];
const heard = new Set();
const tags = { A: "", B: "" };
const status = el("play-status");
const vote = el("vote-duel");
let humanPick = "";
let locked = false;

function syncVote() {
  const both = heard.size === sides.length;
  for (const side of sides) {
    for (const button of el("tags-" + side).children) {
      button.disabled = locked || !heard.has(side);
      button.setAttribute("aria-pressed", String(tags[side] === button.dataset.mood));
    }
    const pick = el("pick-" + side);
    pick.disabled = locked || !both;
    pick.setAttribute("aria-pressed", String(humanPick === side));
  }
  vote.disabled = locked || !(both && tags.A && tags.B && humanPick);
}

function wireClip(side, url, preview) {
  const audio = el("audio-" + side);
  const play = el("play-" + side);
  const badge = el("badge-" + side);
  const hint = el("hint-" + side);
  const update = () => {
    const playing = !audio.paused && !audio.ended && !audio.error;
    const action = playing ? "Pause" : audio.ended ? "Replay" : audio.currentTime ? "Resume" : "Play";
    play.textContent = playing ? "Ⅱ" : "▶";
    play.classList.toggle("playing", playing);
    play.setAttribute("aria-label", action + " clip " + side);
  };
  const failed = () => {
    update();
    hint.hidden = false;
    hint.textContent = "Couldn’t play this clip. Tap play to retry.";
  };
  play.onclick = async () => {
    if (!audio.paused && !audio.error) return audio.pause();
    el("audio-" + (side === "A" ? "B" : "A")).pause();
    if (audio.error) audio.load();
    if (audio.ended) audio.currentTime = 0;
    try {
      await audio.play();
    } catch (error) {
      // Pausing or switching clips can cancel an unresolved play request.
      if (error.name !== "AbortError") failed();
    }
  };
  audio.onplay = audio.onpause = update;
  audio.onplaying = () => {
    hint.hidden = preview;
    hint.textContent = heard.has(side) ? "Emotion heard" : "Listen to the end to tag this clip.";
  };
  audio.onerror = failed;
  audio.onended = () => {
    update();
    if (heard.has(side)) return;
    heard.add(side);
    badge.textContent = "Heard";
    if (preview) return;
    hint.textContent = "Which emotion did you hear?";
    syncVote();
  };
  audio.src = url;
  hint.hidden = preview;
  if (preview) return;
  el("tags-" + side).replaceChildren(...Object.entries(MOOD_LABELS).map(([mood, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.mood = mood;
    button.textContent = label;
    button.onclick = () => { tags[side] = mood; syncVote(); };
    return button;
  }));
}

function reveal(rev) {
  // A retry in the same session returns the saved first vote.
  humanPick = rev.picked_human;
  Object.assign(tags, rev.tags);
  syncVote();
  renderStats(rev.stats);
  for (const side of sides) {
    const isHuman = side === rev.human_side;
    const badge = el("badge-" + side);
    badge.textContent = isHuman ? "HUMAN" : "AI · BULBUL";
    badge.className = "badge-slot " + (isHuman ? "human" : "ai");
    el("card-" + side).classList.add("revealed");
    el("hint-" + side).textContent = "Emotion heard";
  }
  status.textContent = "";
  el("pick-bar").hidden = true;
  el("duel-reveal").hidden = false;
  el("rev-kicker").textContent = "First vote · You picked clip " + humanPick;
  el("rev-title").textContent = rev.spotted_human ? "You spotted the human." : "Bulbul fooled you.";
  const human = MOOD_LABELS[tags[rev.human_side]];
  const ai = MOOD_LABELS[tags[rev.ai_side]];
  el("rev-sub").textContent = `Both aimed for ${MOOD_LABELS[rev.emotion]}. You heard ${human} from the human and ${ai} from the AI.`;
  el("rev-title").focus();
}

async function submitVote(path) {
  if (locked || vote.disabled) return;
  locked = true;
  syncVote();
  status.textContent = "Saving your verdict…";
  try {
    const response = await fetch(path + "/vote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session, tags, human_pick: humanPick }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) {
      status.textContent = "This duel expired or was deleted.";
      return;
    }
    if (!response.ok) throw Error();
    reveal(await response.json());
  } catch {
    locked = false;
    syncVote();
    status.textContent = "Couldn’t confirm your vote. Try again. Only your first vote counts.";
  }
}

async function initArena(id, preview) {
  const path = "/api/duel/" + encodeURIComponent(id);
  el("create-view").hidden = true;
  el("play-view").hidden = false;
  el("duel-heading").innerHTML = "Human or AI?<br>Listen closely.";
  el("duel-sub").textContent = "Finish both clips, tag their emotions and pick the human.";
  status.textContent = "Loading both voices…";
  const res = await fetch(path, { signal: AbortSignal.timeout(15000) });
  if (res.status === 404) { status.textContent = "This duel expired or was deleted."; return; }
  if (!res.ok) throw Error();
  const duel = await res.json();
  status.textContent = "";
  renderStats(duel.stats);
  el("arena-sentence").textContent = `“${duel.sentence}”`;
  el("arena-sentence").lang = "hi";
  wireClip("A", duel.clip_a_url, preview);
  wireClip("B", duel.clip_b_url, preview);
  el("arena").hidden = false;
  if (preview) {
    el("duel-heading").textContent = "Blind preview";
    el("duel-sub").textContent = "Listen without adding a vote to your own duel.";
    const back = el("new-duel-cta");
    back.href = "/duel?id=" + encodeURIComponent(id);
    back.textContent = "My results";
    return;
  }
  for (const side of sides) {
    el("pick-" + side).onclick = () => { humanPick = side; syncVote(); };
  }
  syncVote();
  el("pick-bar").hidden = false;
  vote.onclick = () => submitVote(path);
}

renderOwned();
const token = ownerToken(activeId);
if (!activeId) initCreate(MOOD_LABELS);
else if (token && !params.has("preview")) openResults(activeId, token);
else initArena(activeId, Boolean(token)).catch(() => {
  status.textContent = "Couldn’t load the duel. Refresh to try again.";
});
