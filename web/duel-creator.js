import { openResults, renderStats } from "./duel-owner.js?v=1";

const el = id => document.getElementById(id);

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
let selSentence = "", selCustomToken = "", selEmotion = "", recWavB64 = "", recorder, recStream, recStart = 0, timerId, analyser, meterCtx;
let dictRecorder, dictStream, dictTimer;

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

export async function initCreate(moodLabels) {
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
      selCustomToken = "";
      el("sentence-list").querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      syncLaunch();
    };
    return b;
  }));
  el("emotion-list").replaceChildren(...cfg.emotions.map((em, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "mood-btn"; b.setAttribute("role", "radio");
    b.textContent = moodLabels[em] || em; b.setAttribute("aria-checked", String(i === 0));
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

function applyCustomLine(text, token, sourceLabel, maxEmotion) {
  const pct = (maxEmotion * 100).toFixed(1) + "%";
  el("custom-sent-btn")?.remove();
  const b = document.createElement("button");
  b.type = "button"; b.id = "custom-sent-btn"; b.className = "sent-btn"; b.setAttribute("role", "radio"); b.lang = "hi";
  b.textContent = text; b.setAttribute("aria-checked", "true");
  selSentence = text;
  selCustomToken = token;
  b.onclick = () => {
    selSentence = text;
    selCustomToken = token;
    el("sentence-list").querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b)));
    syncLaunch();
  };
  el("sentence-list").querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", "false"));
  el("sentence-list").append(b);
  el("dictate-status").textContent = `Verified by ${sourceLabel} + Prism (${pct} non-neutral). Now perform it!`;
  syncLaunch();
}

el("note-input").onchange = async e => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  const status = el("dictate-status");
  if (!["image/png", "image/jpeg", "application/pdf"].includes(file.type)) {
    status.textContent = "Choose a PNG, JPEG, or PDF note.";
    return;
  }
  if (file.size > 2_500_000) {
    status.textContent = "Note file must be under 2.5 MB.";
    return;
  }
  status.textContent = "Scanning with Document AI & checking neutrality with Prism…";
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const res = await fetch("/api/duel/note", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_b64: btoa(bin), mime: file.type, filename: file.name.slice(0, 64) || "note" }),
    });
    const data = await res.json();
    if (!res.ok) { status.textContent = data.detail || "Could not scan note."; return; }
    if (!data.neutral_passed) {
      status.textContent = `“${data.text}” rejected — too emotional (${(data.max_emotion * 100).toFixed(1)}% > 30%). Try a flatter note.`;
      return;
    }
    applyCustomLine(data.text, data.token, "Document AI", data.max_emotion);
  } catch {
    status.textContent = "Could not process note file. Please retry.";
  }
};

el("dictate-btn").onclick = async () => {
  const btn = el("dictate-btn");
  const status = el("dictate-status");
  if (dictRecorder?.state === "recording") {
    clearTimeout(dictTimer);
    dictRecorder.stop();
    dictStream?.getTracks().forEach(t => t.stop());
    btn.classList.remove("recording");
    btn.textContent = "Dictate your own line";
    return;
  }
  status.textContent = "Listening… speak a short neutral Hindi line.";
  try {
    dictStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    dictRecorder = new MediaRecorder(dictStream);
    dictRecorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    dictRecorder.onstop = async () => {
      status.textContent = "Cleaning with Dictate & checking neutrality with Prism…";
      try {
        const blob = new Blob(chunks, { type: dictRecorder.mimeType || "audio/webm" });
        const audio_b64 = await blobToWavB64(blob);
        const res = await fetch("/api/duel/dictate", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio_b64 }),
        });
        const data = await res.json();
        if (!res.ok) { status.textContent = data.detail || "Could not dictate line."; return; }
        const pct = (data.max_emotion * 100).toFixed(1) + "%";
        if (!data.neutral_passed) {
          status.textContent = `“${data.text}” rejected — too emotional (${pct} > 30%). Try a flatter line.`;
          return;
        }
        applyCustomLine(data.text, data.token, "Dictate", data.max_emotion);
      } catch {
        status.textContent = "Could not process dictated audio. Please retry.";
      }
    };
    dictRecorder.start();
    btn.classList.add("recording");
    btn.textContent = "Stop & check line";
    dictTimer = setTimeout(() => { if (dictRecorder?.state === "recording") btn.click(); }, 10000);
  } catch {
    status.textContent = "Mic permission denied or unavailable.";
  }
};

el("launch-duel").onclick = async () => {
  const btn = el("launch-duel");
  btn.disabled = true;
  el("create-status").textContent = "Checking words with Saaras & rendering AI twin…";
  try {
    const payload = { sentence: selSentence, emotion: selEmotion, consent: el("consent-box").checked, audio_b64: recWavB64 };
    if (selCustomToken) payload.custom_token = selCustomToken;
    const res = await fetch("/api/duel/create", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    if (!res.ok) { el("create-status").textContent = body.detail || "Could not create duel."; return; }
    openResults(body.duel_id, body.delete_token, true);
  } catch {
    el("create-status").textContent = "Network error. Please retry.";
  } finally {
    syncLaunch(false);
  }
};
