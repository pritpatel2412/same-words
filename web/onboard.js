import { t } from "./locale.js?v=19";

const KEY = "sw-onboard-done";
const steps = () => [
  {
    sel: ".voice",
    title: t("1 · तीनों आवाज़ें सुनें", "1 · Listen to all 3 voices", "1 · ત્રણેય અવાજો સાંભળો"),
    body: t("तीनों बिल्कुल एक ही वाक्य बोलते हैं। अंतर सिर्फ़ आवाज़ के भाव में है।",
      "Every suspect says the exact same words. Only the emotion in the voice differs.",
      "ત્રણેય એક જ વાક્ય બોલે છે. ફરક ફક્ત અવાજના ભાવમાં છે."),
  },
  {
    sel: ".voice .inline-tags",
    title: t("2 · सुनाई दिया भाव चुनें", "2 · Tag each emotion", "2 · સંભળાતો ભાવ પસંદ કરો"),
    body: t("हर कार्ड के नीचे वह भाव दबाएँ जो आपको आवाज़ में सुनाई दिया।",
      "Tap the emotion you hear under each card before picking a culprit.",
      "દરેક કાર્ડ નીચે તમને સંભળાતો ભાવ પસંદ કરો."),
  },
  {
    sel: "#accuse",
    title: t("3 · तस्वीर चुनकर फ़ैसला करें", "3 · Pick & accuse", "3 · પસંદ કરો અને નિર્ણય આપો"),
    body: t("सुराग से मेल खाने वाला संदिग्ध चुनें, फ़ैसला दर्ज करें और अपना लैनयार्ड बैज पाएँ!",
      "Match the witness clue, select a portrait, and accuse — then grab your Voice Detective badge!",
      "સાક્ષીના સંકેત મુજબ ફોટો પસંદ કરી નિર્ણય આપો અને તમારો બૅજ મેળવો!"),
  },
];

let card, activeTarget, index = 0;

function markDone() {
  try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
}
function clearSpot() {
  activeTarget?.classList.remove("echo-spot");
  activeTarget = null;
}
function close() {
  markDone();
  clearSpot();
  card?.remove();
  card = null;
  document.removeEventListener("keydown", onKey);
}
function onKey(e) {
  if (!card) return;
  if (e.key === "Escape") close();
}

function botSvg() {
  return `<div class="echo-bot" aria-hidden="true">
    <span class="echo-antenna"></span>
    <span class="echo-face"><i></i><i></i></span>
    <span class="echo-waves"><b></b><b></b><b></b></span>
  </div>`;
}

function render() {
  const list = steps();
  const s = list[index];
  clearSpot();
  const target = document.querySelector(s.sel);
  if (target) {
    target.classList.add("echo-spot");
    activeTarget = target;
    target.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  const last = index === list.length - 1;
  card.innerHTML = `
    <div class="echo-head">
      ${botSvg()}
      <div>
        <small class="echo-name">Echo · ${index + 1}/${list.length}</small>
        <strong>${s.title}</strong>
      </div>
      <button type="button" class="echo-x" aria-label="${t("बंद करें", "Close", "બંધ કરો")}">×</button>
    </div>
    <p class="echo-body">${s.body}</p>
    <div class="echo-foot">
      <div class="echo-dots" aria-hidden="true">${list.map((_, i) => `<i class="${i === index ? "on" : ""}"></i>`).join("")}</div>
      <div class="echo-actions">
        <button type="button" class="echo-skip">${t("छोड़ें", "Skip", "છોડો")}</button>
        <button type="button" class="pill primary echo-next">${last ? t("खेलें!", "Play!", "રમો!") : t("आगे →", "Next →", "આગળ →")}</button>
      </div>
    </div>`;
  card.querySelector(".echo-x").onclick = close;
  card.querySelector(".echo-skip").onclick = close;
  card.querySelector(".echo-next").onclick = () => {
    if (last) close();
    else { index += 1; render(); }
  };
}

function start(fromStart = true) {
  if (fromStart) index = 0;
  if (!card) {
    card = document.createElement("aside");
    card.className = "echo-guide";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", t("खेल गाइड", "Quick game guide", "રમત માર્ગદર્શિકા"));
    document.body.append(card);
    document.addEventListener("keydown", onKey);
  }
  render();
}

function ready() {
  const seen = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } })();
  const isChallenge = new URLSearchParams(location.search).has("play");
  if (seen || isChallenge) return;
  const round = document.getElementById("round");
  const check = () => {
    if (!round || round.hidden || !document.querySelector(".voice")) {
      setTimeout(check, 250);
      return;
    }
    setTimeout(() => start(true), 450);
  };
  check();
}

// Always allow replaying the guide from the Help dialog ("How to play") or directly via window.openEchoGuide.
window.openEchoGuide = () => start(true);
ready();
