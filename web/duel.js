import { prefetchTabs } from "./select.js?v=17";

prefetchTabs();
const el = id => document.getElementById(id);
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);
const params = new URLSearchParams(location.search);
const activeId = params.get("id");
const MOOD_LABELS = { neutral: "Neutral", happy: "Happy", sad: "Sad", afraid: "Afraid", angry: "Angry" };
const pct = v => (v * 100).toFixed(0) + "%";

// Magnetic cursor-tracking glare on .fx-card
document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  const card = e.target.closest?.(".fx-card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", e.clientX - r.left + "px");
  card.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });

function owned() {
  try { return JSON.parse(localStorage.getItem("sw-duels") || "{}"); } catch { return {}; }
}
function saveOwned(map) {
  try { localStorage.setItem("sw-duels", JSON.stringify(map)); } catch { /* ignore */ }
}
function renderStats(stats) {
  if (!stats) return;
  const h = stats.human, b = stats.bulbul;
  el("st-human").textContent = h.n ? pct(h.hits / h.n) : "—";
  el("st-human-n").textContent = `${h.hits} ${h.hits === 1 ? "win" : "wins"}`;
  el("st-ai").textContent = b.n ? pct(b.hits / b.n) : "—";
  el("st-ai-n").textContent = `${b.hits} ${b.hits === 1 ? "win" : "wins"}`;
}
function renderOwned() {
  const entries = Object.entries(owned());
  el("owned-bar").hidden = !entries.length;
  el("owned-list").replaceChildren(...entries.map(([id, tok]) => {
    const a = document.createElement("a");
    a.className = "pill";
    a.href = `/duel?id=${encodeURIComponent(id)}`;
    a.textContent = id;
    a.dataset.tok = tok;
    return a;
  }));
}

// Pure JS 16 kHz mono 16-bit PCM WAV encoder (no FFmpeg needed on serverless!).
async function blobToWavB64(blob) {
  const arr = await blob.arrayBuffer();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const decoded = await ctx.decodeAudioData(arr);
  const targetRate = 16000;
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start();
  const rendered = await offline.startRendering();
  await ctx.close();
  const samples = rendered.getChannelData(0);
  const out = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(out);
  const wr = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  wr(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); wr(8, "WAVE");
  wr(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, targetRate, true); v.setUint32(28, targetRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  wr(36, "data"); v.setUint32(40, samples.length * 2, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++, off += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(out);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// Reactive Audio Orb visualizer
const orbCanvas = el("orb-canvas");
const octx = orbCanvas.getContext("2d");
let orbRaf, orbLevel = 0;
function drawOrb(progress = 0, active = false) {
  octx.clearRect(0, 0, 240, 240);
  const rBase = 56 + orbLevel * 28;
  octx.beginPath();
  octx.arc(120, 120, rBase + 14, 0, Math.PI * 2);
  octx.fillStyle = active ? `rgba(106,76,245,${0.12 + orbLevel * 0.25})` : "rgba(255,255,255,0.04)";
  octx.fill();
  octx.beginPath();
  octx.arc(120, 120, rBase, 0, Math.PI * 2);
  octx.strokeStyle = active ? `rgba(212,77,240,${0.4 + orbLevel * 0.5})` : "rgba(255,255,255,0.12)";
  octx.lineWidth = 2;
  octx.stroke();
  octx.beginPath();
  octx.arc(120, 120, 96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  octx.strokeStyle = "#0099ff";
  octx.lineWidth = 3;
  octx.lineCap = "round";
  octx.stroke();
}
drawOrb(0, false);

// ---------------- CREATOR MODE ----------------
let selSentence = "", selEmotion = "", recWavB64 = "", recorder, recStream, recStart = 0, timerId, analyser, meterCtx;

function syncLaunch(updateHint = true) {
  const missing = [];
  if (!selSentence) missing.push("choose a line");
  if (!selEmotion) missing.push("pick an emotion");
  if (!recWavB64) missing.push("record 1–12 s audio");
  if (!el("consent-box").checked) missing.push("accept the terms");
  el("launch-duel").disabled = missing.length > 0;
  if (updateHint && recorder?.state !== "recording") {
    const need = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0];
    el("create-status").textContent = missing.length
      ? `To continue: ${need}.`
      : "Ready to create your duel challenge.";
  }
}
el("consent-box").onchange = () => syncLaunch();

async function initCreate() {
  const res = await fetch("/api/duel/config");
  const cfg = await res.json();
  renderStats(cfg.stats);
  el("sentence-list").replaceChildren(...cfg.sentences.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sent-btn"; b.setAttribute("role", "radio"); b.lang = "hi";
    b.textContent = s; b.setAttribute("aria-checked", String(i === 0));
    if (i === 0) selSentence = s;
    b.onclick = () => {
      selSentence = s;
      el("sentence-list").querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      syncLaunch();
    };
    return b;
  }));
  el("emotion-list").replaceChildren(...cfg.emotions.map((em, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "mood-btn"; b.setAttribute("role", "radio");
    b.textContent = MOOD_LABELS[em] || em; b.setAttribute("aria-checked", String(i === 0));
    if (i === 0) selEmotion = em;
    b.onclick = () => {
      selEmotion = em;
      el("emotion-list").querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      syncLaunch();
    };
    return b;
  }));
  syncLaunch();
}

function stopRecording() {
  if (recorder?.state === "recording") recorder.stop();
  cancelAnimationFrame(orbRaf);
  clearInterval(timerId);
  el("rec-btn").classList.remove("recording");
  el("rec-btn").setAttribute("aria-label", "Record again");
  el("rec-label").textContent = "Tap to record again";
  recStream?.getTracks().forEach(t => t.stop());
  meterCtx?.close().catch(() => {});
  orbLevel = 0; drawOrb(0, false);
}

el("rec-btn").onclick = async () => {
  if (recorder?.state === "recording") return stopRecording();
  el("create-status").textContent = "";
  try {
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    meterCtx = new Ctx();
    analyser = meterCtx.createAnalyser();
    analyser.fftSize = 256;
    meterCtx.createMediaStreamSource(recStream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const chunks = [];
    recorder = new MediaRecorder(recStream);
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      el("rec-preview").src = URL.createObjectURL(blob);
      el("rec-preview").hidden = false;
      el("create-status").textContent = "Encoding clean WAV…";
      try {
        recWavB64 = await blobToWavB64(blob);
        syncLaunch(true);
      } catch {
        recWavB64 = "";
        el("create-status").textContent = "Could not encode audio. Try recording again.";
        syncLaunch(false);
      }
    };
    recorder.start();
    recStart = performance.now();
    el("rec-btn").classList.add("recording");
    el("rec-btn").setAttribute("aria-label", "Stop recording");
    el("rec-label").textContent = "Tap to stop";
    const tick = () => {
      analyser.getByteFrequencyData(data);
      orbLevel = data.reduce((a, b) => a + b, 0) / (data.length * 255);
      const elapsed = Math.min(12, (performance.now() - recStart) / 1000);
      drawOrb(elapsed / 12, true);
      if (elapsed >= 12) stopRecording();
      else orbRaf = requestAnimationFrame(tick);
    };
    orbRaf = requestAnimationFrame(tick);
    timerId = setInterval(() => {
      const elapsed = Math.min(12, (performance.now() - recStart) / 1000);
      el("rec-timer").textContent = `${elapsed.toFixed(1)} / 12.0 s`;
    }, 100);
  } catch {
    el("create-status").textContent = "Mic permission denied or unavailable.";
  }
};

el("launch-duel").onclick = async () => {
  const btn = el("launch-duel");
  btn.disabled = true;
  el("create-status").textContent = "Checking words with Saaras & rendering AI twin…";
  try {
    const res = await fetch("/api/duel/create", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sentence: selSentence, emotion: selEmotion, consent: el("consent-box").checked, audio_b64: recWavB64 }),
    });
    const body = await res.json();
    if (!res.ok) { el("create-status").textContent = body.detail || "Could not create duel."; return; }
    const url = location.origin + body.share_url;
    const map = owned(); map[body.duel_id] = body.delete_token; saveOwned(map); renderOwned();
    el("create-view").hidden = true;
    el("share-view").hidden = false;
    el("share-link").textContent = url;
    el("open-duel").href = body.share_url;
    el("copy-duel").onclick = async () => {
      try { await navigator.clipboard.writeText(url); el("share-msg").textContent = "Link copied!"; }
      catch { el("share-msg").textContent = url; }
    };
    el("delete-duel").onclick = async () => {
      const del = await fetch(`/api/duel/${body.duel_id}`, { method: "DELETE", headers: { "X-Delete-Token": body.delete_token } });
      if (del.ok) {
        const m = owned(); delete m[body.duel_id]; saveOwned(m); renderOwned();
        el("share-msg").textContent = "Duel and both voice clips permanently deleted.";
        el("delete-duel").disabled = true;
      }
    };
  } catch {
    el("create-status").textContent = "Network error. Please retry.";
  } finally {
    syncLaunch(false);
  }
};

// ---------------- FRIEND BLIND ARENA ----------------
const tags = { A: "", B: "" };
let humanPick = "";
function syncVote() {
  el("vote-duel").disabled = !(tags.A && tags.B && humanPick);
}
async function initArena(id) {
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
if (activeId) initArena(activeId);
else initCreate();
