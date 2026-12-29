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
  return `<svg class="echo-char" viewBox="0 0 112 112" aria-hidden="true">
    <defs>
      <radialGradient id="echoFur" cx="42%" cy="34%" r="70%">
        <stop offset="0%" stop-color="#8b70ff"/>
        <stop offset="58%" stop-color="#6244ea"/>
        <stop offset="100%" stop-color="#3a258c"/>
      </radialGradient>
      <linearGradient id="echoCream" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#e9e4ff"/>
      </linearGradient>
    </defs>

    <!-- Soft ground shadow -->
    <ellipse class="echo-shadow" cx="56" cy="99" rx="28" ry="6.5" fill="rgba(0,0,0,0.45)"/>

    <!-- Expanding sound ripples (visible on listen mood) -->
    <circle class="echo-ripple r1" cx="56" cy="54" r="34" fill="none" stroke="#0099ff" stroke-width="2"/>
    <circle class="echo-ripple r2" cx="56" cy="54" r="34" fill="none" stroke="#d44df0" stroke-width="1.5"/>

    <g class="echo-creature">
      <!-- Fluffy swaying tail -->
      <path class="echo-tail" d="M78 78 Q103 73 99 54 Q93 47 87 57 Q87 67 74 71 Z"
        fill="url(#echoFur)" stroke="#090909" stroke-width="3" stroke-linejoin="round"/>
      <path d="M92 53 Q97 53 96 60 Q91 58 92 53 Z" fill="#f5f2ff"/>

      <!-- Tiny feet -->
      <ellipse cx="42" cy="90" rx="8.5" ry="5.5" fill="#2e1d6e" stroke="#090909" stroke-width="2.8"/>
      <ellipse cx="70" cy="90" rx="8.5" ry="5.5" fill="#2e1d6e" stroke="#090909" stroke-width="2.8"/>

      <!-- Plush round body -->
      <path class="echo-body-shape" d="M26 66 C22 46 34 32 56 32 C78 32 90 46 86 66 C88 82 77 92 56 92 C35 92 24 82 26 66 Z"
        fill="url(#echoFur)" stroke="#090909" stroke-width="3.2" stroke-linejoin="round"/>

      <!-- Fluffy cream belly -->
      <ellipse cx="56" cy="77" rx="18" ry="12" fill="url(#echoCream)"/>

      <!-- Cozy signal-blue scarf -->
      <path d="M31 64 Q56 73 81 64 Q83 71 78 74 Q56 81 34 74 Q29 71 31 64 Z"
        fill="#0099ff" stroke="#090909" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M62 72 L70 86 Q65 89 60 85 L56 74 Z" fill="#0099ff" stroke="#090909" stroke-width="2.4" stroke-linejoin="round"/>

      <!-- Twitchy fluffy cat ears -->
      <g class="echo-ear echo-ear-l">
        <path d="M31 36 Q24 14 39 14 Q47 16 46 31 Z" fill="url(#echoFur)" stroke="#090909" stroke-width="3" stroke-linejoin="round"/>
        <path d="M33 32 Q30 19 39 19 Q42 21 42 29 Z" fill="#f3a6f7"/>
      </g>
      <g class="echo-ear echo-ear-r">
        <path d="M81 36 Q88 14 73 14 Q65 16 66 31 Z" fill="url(#echoFur)" stroke="#090909" stroke-width="3" stroke-linejoin="round"/>
        <path d="M79 32 Q82 19 73 19 Q70 21 70 29 Z" fill="#f3a6f7"/>
      </g>

      <!-- Cute tilted detective beret -->
      <g class="echo-hat">
        <ellipse cx="55" cy="24" rx="22" ry="9" transform="rotate(-8 55 24)" fill="#20164d" stroke="#090909" stroke-width="2.8"/>
        <circle cx="53" cy="14" r="3.6" fill="#0099ff" stroke="#090909" stroke-width="2"/>
      </g>

      <!-- Soft round face head -->
      <ellipse cx="56" cy="46" rx="28" ry="23" fill="url(#echoFur)" stroke="#090909" stroke-width="3"/>
      <!-- Cream cheek/muzzle fur patch -->
      <path d="M35 50 Q56 43 77 50 Q78 65 56 66 Q34 65 35 50 Z" fill="url(#echoCream)"/>

      <!-- Cozy studio headphones -->
      <path d="M27 46 A29 29 0 0 1 85 46" fill="none" stroke="#18181f" stroke-width="4.5" stroke-linecap="round"/>
      <rect class="echo-cup" x="21" y="38" width="9.5" height="19" rx="4.7" fill="#0099ff" stroke="#090909" stroke-width="2.5"/>
      <rect class="echo-cup" x="81.5" y="38" width="9.5" height="19" rx="4.7" fill="#0099ff" stroke="#090909" stroke-width="2.5"/>
      <rect x="23.5" y="42" width="2.5" height="11" rx="1.2" fill="#99dcff"/>
      <rect x="84" y="42" width="2.5" height="11" rx="1.2" fill="#99dcff"/>

      <!-- Rosy blush cheeks -->
      <ellipse class="echo-blush" cx="38" cy="54" rx="5.2" ry="3" fill="#f089f5" opacity="0.58"/>
      <ellipse class="echo-blush" cx="74" cy="54" rx="5.2" ry="3" fill="#f089f5" opacity="0.58"/>

      <!-- Big glossy sparkling eyes with smooth spring pupils -->
      <g class="echo-eyes">
        <g>
          <circle cx="44.5" cy="46" r="7.2" fill="#120c28"/>
          <circle class="echo-pupil" data-cx="44.5" data-cy="46" cx="44.5" cy="46" r="5.3" fill="#2c1d63"/>
          <circle class="echo-pupil" data-cx="42.2" data-cy="43.3" cx="42.2" cy="43.3" r="2.6" fill="#ffffff"/>
          <circle class="echo-pupil" data-cx="46.8" data-cy="48.2" cx="46.8" cy="48.2" r="1.3" fill="#ffffff"/>
        </g>
        <g>
          <circle cx="67.5" cy="46" r="7.2" fill="#120c28"/>
          <circle class="echo-pupil" data-cx="67.5" data-cy="46" cx="67.5" cy="46" r="5.3" fill="#2c1d63"/>
          <circle class="echo-pupil" data-cx="65.2" data-cy="43.3" cx="65.2" cy="43.3" r="2.6" fill="#ffffff"/>
          <circle class="echo-pupil" data-cx="69.8" data-cy="48.2" cx="69.8" cy="48.2" r="1.3" fill="#ffffff"/>
        </g>
      </g>

      <!-- Happy squeezed ^ ^ eyes (cheer mood) -->
      <g class="echo-happy-eyes" stroke="#181136" stroke-width="3.2" stroke-linecap="round" fill="none">
        <path d="M38.5 47.5 Q44.5 40 50.5 47.5"/>
        <path d="M61.5 47.5 Q67.5 40 73.5 47.5"/>
      </g>

      <!-- Cute tiny nose + expressive cat mouth -->
      <path d="M53.5 52 Q56 50 58.5 52 Q56 54.5 53.5 52 Z" fill="#1d1340"/>
      <path class="echo-mouth-idle" d="M50.5 55 Q53.5 59 56 55.2 Q58.5 59 61.5 55" fill="none" stroke="#1d1340" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse class="echo-mouth-o" cx="56" cy="56.8" rx="3.4" ry="4" fill="#d44df0" stroke="#1d1340" stroke-width="2"/>

      <!-- Tiny plush paws (right paw waves!) -->
      <ellipse class="echo-paw-l" cx="31" cy="74" rx="7" ry="5.5" fill="url(#echoCream)" stroke="#090909" stroke-width="2.6"/>
      <g class="echo-paw-r">
        <ellipse cx="83" cy="71" rx="7" ry="5.5" fill="url(#echoCream)" stroke="#090909" stroke-width="2.6"/>
        <circle cx="85" cy="68.5" r="1.4" fill="#f3a6f7"/>
      </g>
    </g>

    <!-- Floating ambient musical note & sparkles -->
    <text class="echo-note n1" x="14" y="34" font-size="14" font-weight="700" fill="#7cd0ff">♪</text>
    <text class="echo-note n2" x="92" y="28" font-size="13" font-weight="700" fill="#f089f5">✦</text>
    <text class="echo-note n3" x="10" y="66" font-size="12" font-weight="700" fill="#ffffff">✦</text>
  </svg>`;
}

let dock, buddy, bubble, activeTarget, stepIndex = 0, tipIndex = 0, moodTimer, tourOpen = false, pokes = 0, pokeTimer;
let targetEye = { x: 0, y: 0 }, curEye = { x: 0, y: 0 };
const markDone = () => { try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } };
const clearSpot = () => { activeTarget?.classList.remove("echo-spot"); activeTarget = null; };

function setMood(mood, autoReset = 0) {
  clearTimeout(moodTimer);
  dock.dataset.mood = mood;
  if (autoReset > 0) moodTimer = setTimeout(() => { if (!tourOpen) dock.dataset.mood = "idle"; }, autoReset);
}

function bounce(cls = "echo-hop") {
  buddy.classList.remove("echo-hop", "echo-spin");
  void buddy.offsetWidth;
  buddy.classList.add(cls);
}

function spawnBurst(symbols = ["✦", "♪", "★", "♥", "✧", "♪"]) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#7cd0ff", "#d44df0", "#fff", "#a78bfa", "#38bdf8", "#f472b6"];
  symbols.forEach((sym, i) => {
    const p = document.createElement("span");
    p.className = "echo-burst";
    p.textContent = sym;
    p.style.color = colors[i % colors.length];
    const ang = (-Math.PI * 0.85) + (i / Math.max(1, symbols.length - 1)) * Math.PI * 0.7;
    const dist = 46 + (i % 2) * 18;
    p.style.setProperty("--bx", (Math.cos(ang) * dist).toFixed(1) + "px");
    p.style.setProperty("--by", (Math.sin(ang) * dist - 18).toFixed(1) + "px");
    p.style.setProperty("--br", ((i % 2 ? 1 : -1) * 28) + "deg");
    buddy.append(p);
    setTimeout(() => p.remove(), 750);
  });
}

function hideBubble() {
  clearSpot();
  tourOpen = false;
  bubble.hidden = true;
  bubble.classList.remove("is-tour");
}

function say(text, mood = "cheer", ms = 4000, burst = false) {
  if (tourOpen) return;
  setMood(mood, ms);
  bounce();
  if (burst) spawnBurst();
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
  bounce();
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
      say(t("चलिए, पहली आवाज़ सुनें!", "Let's crack this case!", "ચાલો, કેસ ઉકેલીએ!"), "cheer", 3000, true);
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
    const ang = Math.atan2(dy, dx);
    const dist = Math.min(2.6, Math.hypot(dx, dy) / 120);
    targetEye.x = Math.cos(ang) * dist;
    targetEye.y = Math.sin(ang) * dist;
  }, { passive: true });
  const loop = () => {
    curEye.x += (targetEye.x - curEye.x) * 0.14;
    curEye.y += (targetEye.y - curEye.y) * 0.14;
    for (const p of pupils) {
      p.setAttribute("cx", (+p.dataset.cx + curEye.x).toFixed(2));
      p.setAttribute("cy", (+p.dataset.cy + curEye.y).toFixed(2));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function wireReactions() {
  document.addEventListener("click", e => {
    if (e.target.closest?.(".play, #listen-all")) {
      setMood("listen", 3400);
      spawnBurst(["♪", "♫", "♪"]);
      if (!tourOpen && bubble.hidden) bounce();
    } else if (e.target.closest?.(".mood-chip")) {
      const tagged = document.querySelectorAll(".mood-chip[aria-pressed='true']").length;
      if (tagged === 3) {
        say(t("तीनों भाव चुन लिए! अब तस्वीर चुनकर फ़ैसला करें।", "All 3 tagged! Pick a portrait & accuse!", "ત્રણેય ભાવ પસંદ! હવે નિર્ણય આપો!"), "cheer", 3800, true);
      } else {
        setMood("cheer", 1400);
        spawnBurst(["✦", "★"]);
        bounce();
      }
    } else if (e.target.closest?.("#accuse")) {
      setMood("cheer", 2600);
      spawnBurst(["★", "✦", "♪", "★", "♥", "✦"]);
      bounce("echo-spin");
    }
  });
  document.addEventListener("pointerenter", e => {
    const card = e.target.closest?.(".voice");
    if (!card || tourOpen) return;
    const r = card.getBoundingClientRect();
    const br = buddy.getBoundingClientRect();
    const ang = Math.atan2(r.top + r.height / 2 - (br.top + br.height / 2), r.left + r.width / 2 - (br.left + br.width / 2));
    targetEye.x = Math.cos(ang) * 2.5;
    targetEye.y = Math.sin(ang) * 2.5;
  }, true);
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
  buddy.setAttribute("aria-label", t("Echo से टिप या गाइड लें", "Pet Echo for a tip or guide", "Echo પાસેથી ટિપ મેળવો"));
  buddy.innerHTML = characterSvg();
  buddy.onclick = () => {
    clearTimeout(pokeTimer);
    pokes += 1;
    pokeTimer = setTimeout(() => { pokes = 0; }, 1600);
    if (pokes >= 4) {
      pokes = 0;
      tourOpen = false;
      say(t("अरे बाप रे! मेरे कान घूम गए!", "Whoa, easy! My ears are spinning!", "અરે વાહ! મારા કાન ફરી ગયા!"), "cheer", 2600, true);
      bounce("echo-spin");
      return;
    }
    if (tourOpen) { hideBubble(); return; }
    if (!bubble.hidden) { hideBubble(); return; }
    say(tips()[tipIndex++ % tips().length], "cheer", 0, true);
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
