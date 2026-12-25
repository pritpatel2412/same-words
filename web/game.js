import { playerGroup } from "./playback.js?v=2";
import { gallery, help, labels, setArt, setPortrait, tagVoice, verdict } from "./panels.js?v=2";

const byId = id => document.getElementById(id);
const form = byId("guess-form");
const voices = byId("voices");
const button = byId("accuse");
const picker = byId("cases");
const round = byId("round");
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);
const results = JSON.parse(sessionStorage.getItem("same-words-results") || "{}");
let cases, data, player, tags, heard, pending = false;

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
  button.querySelector("span").textContent = done ? "नतीजा देखें" : "फ़ैसला दर्ज करें";
  document.querySelectorAll(".steps i").forEach((dot, i) => dot.classList.toggle("done", i < count));
  byId("direction").textContent = done ? "आपका फ़ैसला दर्ज हो गया है।"
    : ready ? "आपने संदिग्ध " + chosen + " को चुना है।"
    : count === 3 ? "संदिग्ध चुनने के लिए तस्वीर पर टैप करें।"
    : count ? "अभी " + (3 - count) + " आवाज़ों के भाव चुनने हैं।"
    : "तीनों आवाज़ें सुनें और उनकी भावनाएँ चुनें।";
}
function lock(locked) {
  for (const el of voices.querySelectorAll(".tag, input[type=radio]")) el.disabled = locked;
}
function showTag(tag, id) {
  const value = tags[id];
  tag.setAttribute("aria-label", "आवाज़ " + id + " की भावना " + (labels[value] || "चुनें"));
  if (!value) return;
  tag.querySelector("span").textContent = labels[value];
  tag.querySelector("use").setAttribute("href", "#i-check");
  tag.classList.add("filled");
}
function voiceCard(suspect, index) {
  const {id, portrait} = suspect;
  const card = byId("voice-card").content.firstElementChild.cloneNode(true);
  card.style.setProperty("--delay", .09 + .07 * index + "s");
  setPortrait(card.querySelector(".portrait"), portrait);
  card.querySelector("b").textContent = id;
  const radio = card.querySelector("input");
  radio.value = id;
  radio.checked = results[data.id]?.accused === id;
  radio.onchange = guide;
  const tag = card.querySelector(".tag");
  showTag(tag, id);
  tag.onclick = () => {
    if (!heard.has(id)) {
      byId("direction").textContent = "पहले आवाज़ " + id + " सुनें।";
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
  const number = cases.findIndex(item => item.id === data.id) + 1;
  byId("counter").textContent = "मामला " + String(number).padStart(2, "0") + " / " + String(cases.length).padStart(2, "0");
  byId("segments").replaceChildren(...cases.map(item => {
    const bar = document.createElement("i");
    bar.className = item.id === data.id ? "current" : results[item.id] ? "done" : "";
    return bar;
  }));
  setArt(byId("art"), data.scene);
  byId("case-title").textContent = data.title;
  byId("case-story").textContent = data.story;
  byId("evidence").textContent = data.evidence;
  byId("sentence").textContent = "“" + data.sentence + "”";
  voices.replaceChildren(...data.suspects.map(voiceCard));
  lock(Boolean(result));
  guide();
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
    cases ??= await api("cases");
    if (!cases.length) {
      cases = null;
      throw new Error("empty");
    }
    data = await api("cases/" + (id || cases[0].id));
    display();
    if (previous) {
      byId("case-title").focus({preventScroll: true});
      window.scrollTo(0, 0);
    }
  } catch (error) {
    byId("load").hidden = true;
    message(error.message === "empty" ? "अभी कोई मामला उपलब्ध नहीं है।" : "मामला नहीं खुल सका।");
    byId("retry").hidden = false;
    byId("retry").onclick = () => openCase(id);
  }
}
function reveal() {
  player.stop();
  const index = cases.findIndex(item => item.id === data.id);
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
    byId("direction").textContent = missing !== -1 ? "आवाज़ " + data.suspects[missing].id + " का भाव चुनें।"
      : "जिस पर शक है उसकी तस्वीर चुनें।";
    return;
  }
  player.stop();
  message("");
  button.disabled = pending = picker.disabled = true;
  lock(true);
  try {
    results[data.id] = await api("guess", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({session, case_id: data.id, suspect, perceived: tags})
    });
  } catch {
    lock(false);
    message("फ़ैसला दर्ज नहीं हुआ। फिर से कोशिश करें।");
    return;
  } finally {
    button.disabled = pending = picker.disabled = false;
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
for (let i = 0; i < 23; i++) {
  const particle = document.createElement("i");
  particle.style.left = Math.random() * 90 + "%";
  particle.style.top = Math.random() * 105 + "%";
  particle.style.animationDelay = -Math.random() * 10 + "s";
  byId("dust").append(particle);
}
openCase();
