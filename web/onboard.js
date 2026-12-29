import { t } from "./locale.js?v=19";

const KEY = "sw-onboard-done";
const steps = () => [
  {
    sel: ".voice",
    mood: "listen",
    title: t("1 · तीनों आवाज़ें सुनें", "1 · Listen to all 3 voices", "1 · ત્રણેય અવાજો સાંભળો"),
    body: t("तीनों बिल्कुल एक ही वाक्य बोलते हैं। अंतर सिर्फ़ आवाज़ के भाव में है।",
      "Every suspect says the exact same words. Only the emotion in the voice differs.",
      "ત્રણેય એક જ વાક્ય બોલે છે. ફરક ફક્ત અવાજના ભાવમાં છે."),
  },
  {
    sel: ".voice .inline-tags",
    mood: "think",
    title: t("2 · सुनाई दिया भाव चुनें", "2 · Tag each emotion", "2 · સંભળાતો ભાવ પસંદ કરો"),
    body: t("हर कार्ड के नीचे वह भाव दबाएँ जो आपको आवाज़ में सुनाई दिया।",
      "Tap the emotion you hear under each card before picking a culprit.",
      "દરેક કાર્ડ નીચે તમને સંભળાતો ભાવ પસંદ કરો."),
  },
  {
    sel: "#accuse",
    mood: "cheer",
    title: t("3 · तस्वीर चुनकर फ़ैसला करें", "3 · Pick & accuse", "3 · પસંદ કરો અને નિર્ણય આપો"),
    body: t("सुराग से मेल खाने वाला संदिग्ध चुनें, फ़ैसला दर्ज करें और अपना लैनयार्ड बैज पाएँ!",
      "Match the witness clue, select a portrait, and accuse — then grab your Voice Detective badge!",
      "સાક્ષીના સંકેત મુજબ ફોટો પસંદ કરી નિર્ણય આપો અને તમારો બૅજ મેળવો!"),
  },
];

const tips = () => [
  t("शब्दों पर नहीं, आवाज़ के उतार-चढ़ाव पर ध्यान दें!", "Ignore the words — listen for pauses and pitch!", "શબ્દો નહીં, અવાજના ઉતાર-ચઢાવ સાંભળો!"),
  t("‘सभी सुनें’ दबाकर तीनों को साथ में परखें।", "Hit Play all to compare all three back to back!", "‘બધા સાંભળો’ દબાવી ત્રણેયની સરખામણી કરો!"),
  t("1, 2 और 3 कीबोर्ड कुंजियों से भी सुन सकते हैं।", "Psst — keys 1, 2, and 3 play each suspect!", "1, 2 અને 3 કીથી પણ સાંભળી શકો છો!"),
  t("उदासी अक्सर सहज आवाज़ जैसी लगती है — ध्यान से सुनें!", "Careful: sad often hides inside neutral tone!", "ઉદાસી ઘણીવાર સહજ જેવી લાગે છે — ધ્યાનથી સાંભળો!"),
];

function characterSvg() {
  return `<svg class="echo-char" viewBox="0 0 88 88" aria-hidden="true">
    <defs>
      <linearGradient id="echoBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#35247a"/><stop offset="100%" stop-color="#6a4cf5"/>
      </linearGradient>
    </defs>
    <!-- Glowing antenna -->
    <line class="echo-ant" x1="44" y1="16" x2="44" y2="6" stroke="#7cd0ff" stroke-width="3" stroke-linecap="round"/>
    <circle class="echo-ant-tip" cx="44" cy="5.5" r="4" fill="#fff" stroke="#090909" stroke-width="2"/>
    <!-- Floating stubby arms -->
    <rect class="echo-arm echo-arm-l" x="6" y="47" width="12" height="10" rx="5" fill="#6a4cf5" stroke="#090909" stroke-width="2.5"/>
    <rect class="echo-arm echo-arm-r" x="70" y="47" width="12" height="10" rx="5" fill="#6a4cf5" stroke="#090909" stroke-width="2.5"/>
    <!-- Headphone band & ear cups -->
    <path d="M18 44 A26 26 0 0 1 70 44" fill="none" stroke="#1c1c1c" stroke-width="5"/>
    <rect class="echo-cup" x="11" y="34" width="10" height="22" rx="5" fill="#0099ff" stroke="#090909" stroke-width="2.5"/>
    <rect class="echo-cup" x="67" y="34" width="10" height="22" rx="5" fill="#0099ff" stroke="#090909" stroke-width="2.5"/>
    <!-- Body / head -->
    <rect x="17" y="18" width="54" height="54" rx="22" fill="url(#echoBody)" stroke="#090909" stroke-width="3"/>
    <!-- Tiny tilted detective cap visor -->
    <path d="M22 25 Q44 10 66 25 Q44 21 22 25 Z" fill="#1d1444" stroke="#090909" stroke-width="2.5"/>
    <!-- Inner glossy screen face -->
    <rect x="24" y="29" width="40" height="34" rx="14" fill="#0d0d16"/>
    <!-- Soft cheeks -->
    <ellipse cx="30" cy="52" rx="4" ry="2.4" fill="rgba(212,77,240,0.48)"/>
    <ellipse cx="58" cy="52" rx="4" ry="2.4" fill="rgba(212,77,240,0.48)"/>
    <!-- Eye sockets + cursor-tracking pupils -->
    <g class="echo-eyes">
      <circle cx="35" cy="43" r="6" fill="#fff"/>
      <circle cx="53" cy="43" r="6" fill="#fff"/>
      <circle class="echo-pupil" data-cx="35" data-cy="43" cx="35" cy="43" r="2.9" fill="#090909"/>
      <circle class="echo-pupil" data-cx="53" data-cy="43" cx="53" cy="43" r="2.9" fill="#090909"/>
      <circle cx="36.2" cy="41.4" r="1.1" fill="#fff"/>
      <circle cx="54.2" cy="41.4" r="1.1" fill="#fff"/>
    </g>
    <!-- Happy curved eyes (shown on cheer mood) -->
    <g class="echo-happy-eyes" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M30 44 Q35 38 40 44"/><path d="M48 44 Q53 38 58 44"/>
    </g>
    <!-- Soundwave mouth -->
    <g class="echo-mouth" fill="#7cd0ff">
      <rect x="37" y="53" width="2.6" height="5" rx="1.3"/>
      <rect x="42.7" y="51.5" width="2.6" height="8" rx="1.3"/>
      <rect x="48.4" y="53" width="2.6" height="5" rx="1.3"/>
    </g>
    <!-- Tiny sparkles -->
    <text class="echo-spark s1" x="8" y="20" font-size="11" fill="#7cd0ff">✦</text>
    <text class="echo-spark s2" x="72" y="18" font-size="10" fill="#d44df0">✦</text>
  </svg>`;
}

let dock, buddy, bubble, activeTarget, stepIndex = 0, tipIndex = 0, moodTimer, tourOpen = false;
const markDone = () => { try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } };
const clearSpot = () => { activeTarget?.classList.remove("echo-spot"); activeTarget = null; };

function setMood(mood, autoReset = 0) {
  clearTimeout(moodTimer);
  dock.dataset.mood = mood;
  if (autoReset > 0) moodTimer = setTimeout(() => { if (!tourOpen) dock.dataset.mood = "idle"; }, autoReset);
}

function hop() {
  buddy.classList.remove("echo-hop");
  void buddy.offsetWidth;
  buddy.classList.add("echo-hop");
}

function hideBubble() {
  clearSpot();
  tourOpen = false;
  bubble.hidden = true;
  bubble.classList.remove("is-tour");
}

function say(text, mood = "cheer", ms = 3800) {
  if (tourOpen) return;
  setMood(mood, ms);
  hop();
  bubble.classList.remove("is-tour");
  bubble.innerHTML = `<button type="button" class="echo-x" aria-label="${t("बंद करें", "Close", "બંધ કરો")}">×</button>
    <p class="echo-body">${text}</p>
    <div class="echo-mini-links">
      <button type="button" class="echo-tour-btn">${t("गाइड दोबारा देखें", "Replay guide", "માર્ગદર્શિકા જુઓ")}</button>
      <button type="button" class="echo-tip-btn">${t("और टिप →", "Next tip →", "બીજી ટિપ →")}</button>
    </div>`;
  bubble.hidden = false;
  bubble.querySelector(".echo-x").onclick = hideBubble;
  bubble.querySelector(".echo-tour-btn").onclick = () => startTour(true);
  bubble.querySelector(".echo-tip-btn").onclick = () => {
    const list = tips();
    tipIndex = (tipIndex + 1) % list.length;
    say(list[tipIndex], "think", 0);
  };
  clearTimeout(moodTimer);
  if (ms > 0) moodTimer = setTimeout(() => { if (!tourOpen) { bubble.hidden = true; dock.dataset.mood = "idle"; } }, ms);
}

function renderTour() {
  const list = steps();
  const s = list[stepIndex];
  clearSpot();
  const target = document.querySelector(s.sel);
  if (target) {
    target.classList.add("echo-spot");
    activeTarget = target;
    target.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  setMood(s.mood);
  hop();
  const last = stepIndex === list.length - 1;
  bubble.classList.add("is-tour");
  bubble.innerHTML = `
    <div class="echo-tour-top">
      <small class="echo-name">Echo · ${stepIndex + 1}/${list.length}</small>
      <button type="button" class="echo-x" aria-label="${t("बंद करें", "Close", "બંધ કરો")}">×</button>
    </div>
    <strong class="echo-title">${s.title}</strong>
    <p class="echo-body">${s.body}</p>
    <div class="echo-foot">
      <div class="echo-dots" aria-hidden="true">${list.map((_, i) => `<i class="${i === stepIndex ? "on" : ""}"></i>`).join("")}</div>
      <div class="echo-actions">
        <button type="button" class="echo-skip">${t("छोड़ें", "Skip", "છોડો")}</button>
        <button type="button" class="pill primary echo-next">${last ? t("खेलें!", "Play!", "રમો!") : t("आगे →", "Next →", "આગળ →")}</button>
      </div>
    </div>`;
  bubble.hidden = false;
  bubble.querySelector(".echo-x").onclick = () => { markDone(); hideBubble(); setMood("idle"); };
  bubble.querySelector(".echo-skip").onclick = () => { markDone(); hideBubble(); setMood("idle"); };
  bubble.querySelector(".echo-next").onclick = () => {
    if (last) {
      markDone();
      hideBubble();
      say(t("चलिए, पहली आवाज़ सुनें!", "Let's hear suspect A!", "ચાલો, પહેલો અવાજ સાંભળીએ!"), "cheer", 2800);
    } else {
      stepIndex += 1;
      renderTour();
    }
  };
}

function startTour(fromStart = true) {
  tourOpen = true;
  if (fromStart) stepIndex = 0;
  renderTour();
}

function wireEyes() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pupils = [...buddy.querySelectorAll(".echo-pupil")];
  document.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = buddy.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const angle = Math.atan2(dy, dx);
    const dist = Math.min(2.2, Math.hypot(dx, dy) / 140);
    const ox = Math.cos(angle) * dist, oy = Math.sin(angle) * dist;
    pupils.forEach(p => {
      p.setAttribute("cx", (+p.dataset.cx + ox).toFixed(2));
      p.setAttribute("cy", (+p.dataset.cy + oy).toFixed(2));
    });
  }, { passive: true });
}

function wireReactions() {
  document.addEventListener("click", e => {
    if (e.target.closest?.(".play, #listen-all")) {
      setMood("listen", 3000);
      if (!tourOpen && bubble.hidden) hop();
    } else if (e.target.closest?.(".mood-chip")) {
      const tagged = document.querySelectorAll(".mood-chip[aria-pressed='true']").length;
      if (tagged === 3) say(t("तीनों भाव चुन लिए! अब तस्वीर चुनकर फ़ैसला करें।", "All 3 tagged! Pick a portrait and accuse.", "ત્રણેય ભાવ પસંદ! હવે નિર્ણય આપો."), "cheer", 3400);
      else setMood("cheer", 1400);
    } else if (e.target.closest?.("#accuse")) {
      setMood("cheer", 2200);
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !bubble.hidden) { markDone(); hideBubble(); setMood("idle"); }
  });
}

function mount() {
  dock = document.createElement("div");
  dock.className = "echo-dock";
  dock.dataset.mood = "idle";
  bubble = document.createElement("aside");
  bubble.className = "echo-bubble";
  bubble.setAttribute("role", "dialog");
  bubble.setAttribute("aria-label", t("Echo गाइड", "Echo guide", "Echo માર્ગદર્શિકા"));
  bubble.hidden = true;
  buddy = document.createElement("button");
  buddy.type = "button";
  buddy.className = "echo-buddy";
  buddy.setAttribute("aria-label", t("Echo से टिप या गाइड लें", "Ask Echo for a tip or guide", "Echo પાસેથી ટિપ મેળવો"));
  buddy.innerHTML = characterSvg();
  buddy.onclick = () => {
    if (tourOpen) { hideBubble(); return; }
    if (!bubble.hidden) { hideBubble(); return; }
    say(tips()[tipIndex++ % tips().length], "think", 0);
  };
  dock.append(bubble, buddy);
  document.body.append(dock);
  wireEyes();
  wireReactions();
  window.openEchoGuide = () => startTour(true);

  const seen = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } })();
  const isChallenge = new URLSearchParams(location.search).has("play");
  if (!seen && !isChallenge) {
    const round = document.getElementById("round");
    const wait = () => {
      if (!round || round.hidden || !document.querySelector(".voice")) { setTimeout(wait, 250); return; }
      setTimeout(() => startTour(true), 450);
    };
    wait();
  }
}

mount();
