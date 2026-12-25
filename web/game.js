import "./motion.js";
import { sceneText, setupLocale, switchLanguage, t } from "./locale.js?v=6";
import { caseList, initialCase, wireScore } from "./challenge.js?v=6";
import { playerGroup } from "./playback.js?v=4";
import { gallery, help, labels, setArt, setPortrait, spokenMenu, tagVoice, verdict } from "./panels.js?v=6";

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
setupLocale();

async function api(path, init) {
  const response = await fetch("/api/" + path, init);
  if (!response.ok) throw new Error();
  return response.json();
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
  byId("direction").textContent = done ? t("आपका फ़ैसला दर्ज हो गया है।", "Your verdict is in.", "તમારો નિર્ણય નોંધાયો છે.")
    : ready ? t("आपने संदिग्ध " + chosen + " को चुना है।", "You chose suspect " + chosen + ".", "તમે " + chosen + " પસંદ કર્યું છે.")
    : count === 3 ? t("संदिग्ध चुनने के लिए तस्वीर पर टैप करें।", "Tap a portrait to choose a suspect.", "શંકાસ્પદ વ્યક્તિ પસંદ કરવા ફોટો પર ટૅપ કરો.")
    : count ? t("अभी " + (3 - count) + " आवाज़ों के भाव चुनने हैं।", count + " of 3 voices tagged.", "૩માંથી " + count + " અવાજના ભાવ પસંદ કર્યા.")
    : t("तीनों आवाज़ें सुनें और उनकी भावनाएँ चुनें।", "Listen and tag each voice with the emotion you hear.", "દરેક અવાજ સાંભળો અને તેનો ભાવ પસંદ કરો.");
}
function lock(locked) {
  for (const el of voices.querySelectorAll(".tag, input[type=radio]")) el.disabled = locked;
}
function showTag(tag, id) {
  const value = tags[id];
  tag.setAttribute("aria-label", t("आवाज़ " + id + " की भावना " + (labels[value] || "चुनें"), "Voice " + id + ", " + (labels[value] || "choose emotion"), "અવાજ " + id + ", " + (labels[value] || "ભાવ પસંદ કરો")));
  if (!value) { tag.querySelector("span").textContent = t("भावना चुनें", "Choose emotion", "ભાવ પસંદ કરો"); return; }
  tag.querySelector("span").textContent = labels[value];
  tag.querySelector("use").setAttribute("href", "#i-check");
  tag.classList.add("filled");
}
function voiceCard(suspect, index) {
  const {id, portrait} = suspect;
  const card = byId("voice-card").content.firstElementChild.cloneNode(true);
  card.style.setProperty("--delay", .09 + .07 * index + "s");
  setPortrait(card.querySelector(".portrait"), portrait);
  card.querySelector(".identity-label").firstChild.textContent = t("संदिग्ध ", "Suspect ", "શંકાસ્પદ ");
  card.querySelector("b").textContent = id;
  const radio = card.querySelector("input");
  radio.value = id;
  radio.checked = results[data.id]?.accused === id;
  radio.onchange = guide;
  const tag = card.querySelector(".tag");
  showTag(tag, id);
  tag.onclick = () => {
    if (!heard.has(id)) {
      byId("direction").textContent = t("पहले आवाज़ " + id + " सुनें।", "Listen to voice " + id + " first.", "પહેલાં " + id + " નો અવાજ સાંભળો.");
      card.querySelector(".play").click();
      return;
    }
    player.stop();
    tagVoice(id, data.options, tags[id], value => {
      tags[id] = value;
      showTag(tag, id);
      guide();
    });
  };
  player.attach(card, suspect);
  return card;
}
function display() {
  const result = results[data.id];
  tags = {...result?.perceived};
  heard = new Set();
  player = playerGroup(byId("listen-all"), id => { heard.add(id); message(""); }, message);
  currentBase = inventory.find(item => item.id === data.id).base;
  const number = (cases.findIndex(item => item.id === data.id) + 1) || (cases.findIndex(item => item.base === currentBase) + 1);
  variants = inventory.filter(item => item.base === currentBase);
  byId("interface").disabled = false;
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
async function openCase(id) {
  const previous = data;
  player?.destroy();
  picker.disabled = round.hidden = byId("retry").hidden = true;
  round.classList.remove("enter");
  message("");
  byId("load").hidden = false;
  try {
    inventory ??= await api("cases");
    cases = caseList(inventory);
    if (!cases.length) {
      inventory = null;
      throw new Error("empty");
    }
    data = await api("cases/" + initialCase(cases, inventory, id, results));
    display();
    if (previous) {
      byId("case-title").focus({preventScroll: true});
      window.scrollTo(0, 0);
    }
  } catch (error) {
    byId("load").hidden = true;
    message(error.message === "empty" ? t("अभी कोई मामला उपलब्ध नहीं है।", "No cases available yet.", "હાલમાં કોઈ કેસ ઉપલબ્ધ નથી.") : t("मामला नहीं खुल सका।", "Could not load the case.", "કેસ ખૂલી શક્યો નથી."));
    byId("retry").hidden = false;
    byId("retry").onclick = () => openCase(id);
  }
}
function reveal() {
  player.stop();
  wireScore(session, results, player, inventory);
  const index = cases.findIndex(item => item.id === data.id || (!switcher.hidden && item.base === currentBase));
  const next = [...cases.slice(index + 1), ...cases.slice(0, index)].find(item => !results[item.id]);
  verdict(data, results[data.id], next && (() => openCase(next.id)));
}
form.onsubmit = async event => {
  event.preventDefault();
  if (pending) return;
  if (results[data.id]) return reveal();
  const suspect = form.elements.suspect.value;
  const missing = data.suspects.findIndex(person => !tags[person.id]);
  if (missing !== -1 || !suspect) {
    const target = missing !== -1 ? voices.children[missing].querySelector(".tag") : form.elements.suspect[0];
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
  tags = results[data.id].perceived;
  form.elements.suspect.value = results[data.id].accused;
  data.suspects.forEach(({id}, i) => showTag(voices.children[i].querySelector(".tag"), id));
  guide();
  reveal();
};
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
