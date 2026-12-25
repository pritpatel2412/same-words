const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
const stamp = seconds => "0:" + String(Math.ceil(seconds)).padStart(2, "0");
// Share one AudioContext and cache decoded clips for zero-wait replays and case switches.
let sharedCtx;
const clipCache = new Map();
const MAX_CACHE = 36;
function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  return (sharedCtx ??= new Ctx());
}
function rememberClip(url, entry) {
  if (clipCache.size >= MAX_CACHE) {
    const oldest = clipCache.keys().next().value;
    URL.revokeObjectURL(clipCache.get(oldest).blobUrl);
    clipCache.delete(oldest);
  }
  clipCache.set(url, entry);
}

// Take peak levels directly from the recording, sampling each bar's own time window.
export function envelope(signal, count) {
  if (!signal || count < 1) return [];
  const peaks = Array.from({ length: count }, (_, i) => {
    let peak = 0;
    // Divide last so the final endpoint is always exactly signal.length.
    const end = Math.floor((i + 1) * signal.length / count);
    for (let j = Math.floor(i * signal.length / count); j < end; j++) {
      peak = Math.max(peak, Math.abs(signal[j]));
    }
    return Math.sqrt(peak);
  });
  const maximum = Math.max(...peaks, .001);
  return peaks.map(level => level / maximum);
}

function waveform(canvas, audio) {
  const ctx = canvas.getContext("2d");
  let frame, signal, bars = [], width, height;
  function draw() {
    cancelAnimationFrame(frame);
    const progress = audio.currentTime / audio.duration || 0;
    if (!prefersStill.matches) {
      const peak = bars[Math.floor(progress * bars.length)] || 0;
      canvas.closest(".voice")?.style.setProperty("--level", audio.paused ? 0 : peak);
    }
    ctx.clearRect(0, 0, width, height);
    const spacing = width / (bars.length || 1);
    bars.forEach((value, i) => {
      const distance = i - bars.length * progress;
      const lift = audio.paused || prefersStill.matches ? 0 : Math.max(0, 1 - Math.abs(distance) / 4);
      const h = 3 + value * (height - 14) + 8 * lift;
      ctx.fillStyle = distance < 0 || lift > .4 ? "#fff" : "#999";
      ctx.beginPath();
      ctx.roundRect(i * spacing, (height - h) / 2, spacing * .57, h, 2);
      ctx.fill();
    });
    if (!audio.paused && !prefersStill.matches) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const scale = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    bars = envelope(signal, Math.floor(width / 4));
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const controller = new AbortController();
  const events = ["play", "pause", "seeked", "timeupdate"];
  events.forEach(event => audio.addEventListener(event, draw, {signal: controller.signal}));
  return {
    setSignal(decoded) {
      if (controller.signal.aborted) return;
      signal = decoded;
      resize();
    },
    async load(bytes) {
      const buffer = await getAudioCtx().decodeAudioData(bytes);
      if (controller.signal.aborted) return null;
      signal = buffer.getChannelData(0);
      resize();
      return signal;
    },
    destroy() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
    }
  };
}

export function playerGroup(all, onHeard, onError) {
  const english = document.documentElement.lang === "en";
  const gu = document.documentElement.lang === "gu";
  const tracks = [];
  const lifetime = new AbortController();
  let sequence = false;
  function sequenceMode(value) {
    sequence = value;
    all.querySelector("use").setAttribute("href", value ? "#i-stop" : "#i-headphones");
    all.querySelector("span").textContent = gu ? (value ? "રોકો" : "બધા સાંભળો") : english ? (value ? "Stop" : "Play all") : (value ? "रोकें" : "सभी सुनें");
  }
  function stop() {
    sequenceMode(false);
    tracks.forEach(track => track.pause());
  }
  function start(audio, restart = false) {
    if (restart || audio.ended) audio.currentTime = 0;
    audio.play().catch(error => {
      if (error.name === "AbortError" || lifetime.signal.aborted) return;
      stop();
      onError(gu ? "અવાજ વાગ્યો નથી. ફરી પ્રયાસ કરો." : english ? "Could not play audio. Press play again." : "आवाज़ नहीं चल सकी। फिर से प्ले दबाएँ।");
    });
  }
  all.onclick = () => {
    const running = sequence;
    stop();
    if (running) return;
    sequenceMode(true);
    start(tracks[0], true);
  };
  function attach(card, { id, audio_url }) {
    const audio = new Audio();
    audio.datasetSuspect = id;
    const index = tracks.push(audio) - 1;
    const button = card.querySelector(".play");
    const range = card.querySelector("input[type=range]");
    const time = card.querySelector("time");
    const wave = waveform(card.querySelector("canvas"), audio);
    range.setAttribute("aria-label", gu ? "અવાજ " + id + " આગળ પાછળ કરો" : english ? "Seek voice " + id : "आवाज़ " + id + " में आगे या पीछे जाएँ");
    function mark(active) {
      card.classList.toggle("playing", active);
      document.body.classList.toggle("speaking", tracks.some(track => !track.paused));
      button.querySelector("use").setAttribute("href", active ? "#i-pause" : "#i-play");
      button.setAttribute("aria-label", gu ? id + (active ? " રોકો" : " સાંભળો") : english ? (active ? "Pause " : "Play ") + id : "आवाज़ " + id + (active ? " रोकें" : " सुनें"));
    }
    mark(false);
    const update = () => {
      if (!Number.isFinite(audio.duration)) return;
      range.disabled = false;
      range.value = 100 * audio.currentTime / audio.duration;
      time.textContent = stamp(audio.ended ? audio.duration : audio.duration - audio.currentTime);
    };
    audio.onloadedmetadata = audio.ontimeupdate = update;
    audio.onplaying = () => { mark(true); onHeard(id); };
    audio.onpause = () => mark(false);
    audio.onended = () => {
      mark(false);
      if (sequence && tracks[index + 1]) start(tracks[index + 1], true);
      else sequenceMode(false);
    };
    range.oninput = () => { audio.currentTime = audio.duration * Number(range.value) / 100; };
    button.onclick = () => {
      const playing = !audio.paused;
      stop();
      if (!playing) start(audio);
    };
    // Cache decoded WAVs in memory so replays and revisited cases play in 0 ms.
    const cached = clipCache.get(audio_url);
    if (cached) {
      audio.src = cached.blobUrl;
      if (cached.signal) wave.setSignal(cached.signal);
    } else {
      button.disabled = all.disabled = true;
      fetch(audio_url, {signal: lifetime.signal}).then(async response => {
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (lifetime.signal.aborted) return;
        const blobUrl = URL.createObjectURL(blob);
        audio.src = blobUrl;
        const entry = { blobUrl, signal: null };
        rememberClip(audio_url, entry);
        blob.arrayBuffer().then(bytes => wave.load(bytes)).then(sig => {
          if (sig) entry.signal = sig;
        }).catch(() => { range.style.opacity = 1; });
      }).catch(() => {
        if (!lifetime.signal.aborted) audio.src = audio_url;
      }).finally(() => {
        if (lifetime.signal.aborted) return;
        button.disabled = false;
        all.disabled = tracks.some(track => !track.src);
      });
    }
    lifetime.signal.addEventListener("abort", () => {
      wave.destroy();
      audio.removeAttribute("src");
      audio.load();
    });
  }
  return {
    attach, stop,
    playOnly(id) {
      const target = tracks.find(track => track.datasetSuspect === id);
      if (!target) return false;
      const wasPlaying = !target.paused;
      stop();
      if (!wasPlaying) start(target, true);
      return !wasPlaying;
    },
    destroy() { stop(); lifetime.abort(); }
  };
}
