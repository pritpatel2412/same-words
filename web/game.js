import "./motion.js";
import { sceneText, setupLocale, switchLanguage, t, ui } from "./locale.js?v=19";
import { caseList, initialCase, wireScore } from "./challenge.js?v=18";
import { playerGroup } from "./playback.js?v=12";
import { faceIcon, gallery, help, labels, setArt, setPortrait, spokenMenu, verdict } from "./panels.js?v=15";
import { cachedFetch, clearCache, enhanceSelect, prefetchTabs } from "./select.js?v=15";

const byId = id => document.getElementById(id);
const form = byId("guess-form");
const voices = byId("voices");
const button = byId("accuse");
const picker = byId("cases");
const round = byId("round");
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);
const results = JSON.parse(sessionStorage.getItem("same-words-results") || "{}");
let inventory, cases, data, player, tags, heard, pending = false;
let variants = [];
let currentBase;
const switcher = byId("language");
const caseCache = new Map();
setupLocale();
const interfaceMenu = enhanceSelect(byId("interface"));
prefetchTabs();

async function api(path, init) {
  const response = await fetch("/api/" + path, init);
  if (!response.ok) throw new Error();
  return response.json();
}
async function fetchInventory(refresh) {
  if (refresh) return api("cases", {cache: "no-store"});
  return cachedFetch("/api/cases", { ttlMs: 300000 });
}
async function fetchCase(caseId) {
  if (caseCache.has(caseId)) return caseCache.get(caseId);
  const payload = await cachedFetch("/api/cases/" + caseId, { ttlMs: 300000 });
  caseCache.set(caseId, payload);
  return payload;
}
function prefetchNext() {
  if (!cases?.length || !data) return;
  const idx = cases.findIndex(item => item.id === data.id);
  const next = [...cases.slice(idx + 1), ...cases.slice(0, Math.max(idx, 0))].find(item => !results[item.id]);
  if (!next || caseCache.has(next.id)) return;
  const run = () => fetchCase(next.id).then(c => c.suspects.forEach(s => fetch(s.audio_url))).catch(() => {});
  (window.requestIdleCallback || (fn => setTimeout(fn, 600)))(run);
}
function message(text) {
  byId("error").textContent = text;
}
function guide() {
  const count = Object.keys(tags).length;
  const chosen = form.elements.suspect.value;
  const done = results[data.id];
  const ready = count === 3 && chosen;
  button.classList.toggle("ready", Boolean(ready));
  button.querySelector("span").textContent = done ? t("नतीजा देखें", "See verdict", "પરિણામ જુઓ") : t("फ़ैसला दर्ज करें", "Accuse", "નિર્ણય આપો");
  document.querySelectorAll(".steps i").forEach((dot, i) => dot.classList.toggle("done", i < count));
  byId("direction").textContent = done ? t("फ़ैसला दर्ज", "Verdict saved", "નિર્ણય નોંધાયો")
    : ready ? t(chosen + " चुना · तैयार", "Pick " + chosen + " · ready", chosen + " પસંદ · તૈયાર")
    : count === 3 ? t("3/3 भाव · तस्वीर चुनें", "3/3 tagged · pick portrait", "૩/૩ ભાવ · ફોટો પસંદ કરો")
    : count ? `${count}/3 ` + t("भाव चुने", "tagged", "ભાવ")
    : t("सुनें → भाव चुनें → फ़ैसला करें", "Listen → tag → accuse", "સાંભળો → ભાવ → નિર્ણય");
}
function lock(locked) {
  for (const el of voices.querySelectorAll(".mood-chip, input[type=radio]")) el.disabled = locked;
}
function syncChips(group, id) {
  const value = tags[id];
  group.setAttribute("aria-label", t("आवाज़ " + id + " की भावना", "Emotion for voice " + id, "અવાજ " + id + " નો ભાવ"));
  for (const chip of group.querySelectorAll(".mood-chip")) {
    chip.setAttribute("aria-pressed", String(chip.dataset.mood === value));
  }
}
function voiceCard(suspect, index) {
  const {id, portrait} = suspect;
  const card = byId("voice-card").content.firstElementChild.cloneNode(true);
  card.dataset.suspect = id;
  card.style.setProperty("--delay", .09 + .07 * index + "s");
  card.querySelector(".keycap").textContent = String(index + 1);
  card.querySelector(".heard-badge").append(t("सुना", "Heard", "સાંભળ્યું"));
  setPortrait(card.querySelector(".portrait"), portrait);
  card.querySelector(".identity-label").firstChild.textContent = t("संदिग्ध ", "Suspect ", "શંકાસ્પદ ");
  card.querySelector("b").textContent = id;
  const radio = card.querySelector("input");
  radio.value = id;
  radio.checked = results[data.id]?.accused === id;
  radio.onchange = guide;
  const group = card.querySelector(".inline-tags");
  for (const mood of data.options) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "mood-chip";
    chip.dataset.mood = mood;
    const text = document.createElement("span");
    text.textContent = labels[mood];
    chip.append(faceIcon(mood), text);
    chip.onclick = () => {
      if (!heard.has(id) && !results[data.id]) {
        byId("direction").textContent = t("पहले आवाज़ " + id + " सुनें — प्ले हो रही है।", "Listen to voice " + id + " first — playing now.", "પહેલાં " + id + " સાંભળો — વાગી રહ્યું છે.");
        card.classList.remove("nudge");
        void card.offsetWidth;
        card.classList.add("nudge");
        card.querySelector(".play").click();
        return;
      }
      tags[id] = mood;
      syncChips(group, id);
      guide();
    };
    group.append(chip);
  }
  syncChips(group, id);
  player.attach(card, suspect);
  return card;
}
function display() {
  const result = results[data.id];
  tags = {...result?.perceived};
  heard = new Set();
  player = playerGroup(byId("listen-all"), id => {
    heard.add(id);
    voices.querySelector(`.voice[data-suspect="${id}"]`)?.classList.add("heard");
    message("");
  }, message);
  currentBase = inventory.find(item => item.id === data.id).base;
  const number = (cases.findIndex(item => item.id === data.id) + 1) || (cases.findIndex(item => item.base === currentBase) + 1);
  variants = inventory.filter(item => item.base === currentBase);
  byId("interface").disabled = false;
  interfaceMenu?.sync();
  sceneText(data, number, cases.length, variants);
  sessionStorage.setItem("current-case", data.id);
  byId("segments").replaceChildren(...cases.map(item => {
    const bar = document.createElement("i");
    bar.className = cases[number - 1].id === item.id ? "current" : results[item.id] ? "done" : "";
    return bar;
  }));
  setArt(byId("art"), data.scene);
  voices.replaceChildren(...data.suspects.map(voiceCard));
  lock(Boolean(result));
  guide();
  wireScore(session, results, player, inventory);
  round.hidden = false;
  byId("load").hidden = true;
  picker.disabled = false;
  round.classList.add("enter");
}
function showEmptyInventory() {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  byId("empty-title").textContent = t("अभी कोई मामला उपलब्ध नहीं है", "No cases available yet", "હાલમાં કોઈ કેસ ઉપલબ્ધ નથી");
  byId("empty-note").textContent = local ? t(
    "इस कॉपी में रिकॉर्डिंग शामिल नहीं हैं। ऑनलाइन खेलें या यहाँ प्रयोग के नतीजे देखें।",
    "Recordings are separate from the source code. Play online or explore the results here.",
    "સોર્સ કોડમાં રેકૉર્ડિંગ સામેલ નથી. ઑનલાઇન રમો અથવા અહીં પ્રયોગનાં પરિણામ જુઓ."
  ) : t(
    "क्या सिर्फ़ शब्दों से मामला सुलझ सकता है? लैब में इस प्रयोग के नतीजे देखें।",
    "Could the words alone give away the culprit? See what happened when we tested it.",
    "શું માત્ર શબ્દોથી ગુનેગારને ઓળખી શકાય? લૅબમાં આ પ્રયોગનાં પરિણામ જુઓ."
  );
  byId("read-results").textContent = t("प्रयोग के नतीजे देखें", "See the text-only test", "પ્રયોગનાં પરિણામ જુઓ");
  if (local) {
    const play = byId("play-online");
    play.querySelector("span").textContent = t("ऑनलाइन खेलें", "Play online", "ઑનલાઇન રમો");
    play.href = "https://same-words-ten.vercel.app/?ui=" + ui;
    play.hidden = false;
  }
  byId("empty-cases").hidden = false;
}
function offerRetry(id) {
  byId("load").hidden = true;
  byId("retry").hidden = false;
  byId("retry").onclick = () => openCase(id, true);
}
async function openCase(id, refresh = false) {
  const previous = data;
  player?.destroy();
  picker.disabled = round.hidden = byId("empty-cases").hidden = byId("retry").hidden = true;
  round.classList.remove("enter");
  message("");
  byId("load").hidden = false;
  try {
    inventory ??= await fetchInventory(refresh);
    cases = caseList(inventory);
    if (!inventory.length) {
      clearCache("/api/cases");
      inventory = null;
      showEmptyInventory();
      offerRetry(id);
      return;
    }
    if (!cases.length) {
      inventory = null;
      throw new Error("empty");
    }
    const targetId = initialCase(cases, inventory, id, results);
    data = await fetchCase(targetId);
    display();
    prefetchNext();
    if (previous) {
      byId("case-title").focus({preventScroll: true});
      window.scrollTo(0, 0);
    }
  } catch (error) {
    message(error.message === "empty" ? t("अभी कोई मामला उपलब्ध नहीं है।", "No cases available yet.", "હાલમાં કોઈ કેસ ઉપલબ્ધ નથી.") : t("मामला नहीं खुल सका।", "Could not load the case.", "કેસ ખૂલી શક્યો નથી."));
    offerRetry(id);
  }
}
function reveal() {
  player.stop();
  wireScore(session, results, player, inventory);
  const index = cases.findIndex(item => item.id === data.id || (!switcher.hidden && item.base === currentBase));
  const next = [...cases.slice(index + 1), ...cases.slice(0, index)].find(item => !results[item.id]);
  const foreign = variants.length > 1 && !switcher.hidden ? () => switcher.click() : null;
  verdict(data, results[data.id], next && (() => openCase(next.id)), player, foreign);
}
form.onsubmit = async event => {
  event.preventDefault();
  if (pending) return;
  if (results[data.id]) return reveal();
  const suspect = form.elements.suspect.value;
  const missing = data.suspects.findIndex(person => !tags[person.id]);
  if (missing !== -1 || !suspect) {
    const target = missing !== -1 ? voices.children[missing].querySelector(".mood-chip") : form.elements.suspect[0];
    target.focus();
    byId("direction").textContent = missing !== -1 ? t("आवाज़ " + data.suspects[missing].id + " का भाव चुनें।", "Tag voice " + data.suspects[missing].id + " first.", data.suspects[missing].id + " નો ભાવ પસંદ કરો.")
      : t("जिस पर शक है उसकी तस्वीर चुनें।", "Select a portrait first.", "પહેલાં એક ફોટો પસંદ કરો.");
    return;
  }
  player.stop();
  message("");
  switcher.disabled = button.disabled = pending = picker.disabled = true;
  lock(true);
  try {
    results[data.id] = await api("guess", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({session, case_id: data.id, suspect, perceived: tags})
    });
  } catch {
    lock(false);
    message(t("फ़ैसला दर्ज नहीं हुआ। फिर से कोशिश करें।", "Could not save your guess. Please try again.", "નિર્ણય નોંધાયો નથી. ફરી પ્રયાસ કરો."));
    return;
  } finally {
    switcher.disabled = button.disabled = pending = picker.disabled = false;
  }
  sessionStorage.setItem("same-words-results", JSON.stringify(results));
  clearCache("/api/report", "/api/leaderboard", "/api/language-wars");
  tags = results[data.id].perceived;
  form.elements.suspect.value = results[data.id].accused;
  data.suspects.forEach(({id}, i) => syncChips(voices.children[i].querySelector(".inline-tags"), id));
  guide();
  reveal();
};
byId("panel").addEventListener("close", () => player?.stop());
picker.onclick = () => {
  player.stop();
  gallery(cases, data.id, results, openCase);
};
byId("help").onclick = () => { player?.stop(); help(); };
document.addEventListener("visibilitychange", () => { if (document.hidden) player?.stop(); });
switcher.onclick = () => {
  player.stop();
  spokenMenu(variants, data.id, results, id => { sessionStorage.setItem("foreign-ear", id); openCase(id); });
};
byId("interface").onchange = event => {
  if (!pending) switchLanguage(event.target.value, inventory, currentBase);
};
openCase();
cachedFetch("/api/leaderboard?me=" + session, {
  ttlMs: 30000,
  onData(board) {
    const chip = byId("chip-handle");
    if (!board?.your_handle || !chip) return;
    chip.textContent = board.your_handle + (board.you ? ` · #${board.you.rank}` : "");
    chip.hidden = false;
  },
}).catch(() => {});
