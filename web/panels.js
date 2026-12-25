import { english, gujarati, languages, t, title, voiceName } from "./locale.js?v=15";
import { buildProofBox } from "./proof.js?v=15";

const panel = document.getElementById("panel");
const body = document.getElementById("panel-body");
const close = () => panel.close();
panel.querySelector(".close").onclick = close;
panel.onclick = event => { if (event.target === panel) close(); };
export const labels = gujarati ? {
  neutral: "સહજ", happy: "ખુશી", sad: "ઉદાસી", afraid: "ડર", angry: "ગુસ્સો"
} : english ? {
  neutral: "Neutral", happy: "Happy", sad: "Sad", afraid: "Afraid", angry: "Angry"
} : {
  neutral: "सहज", happy: "खुशी", sad: "उदासी", afraid: "डर", angry: "गुस्सा"
};

export function node(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
}
function icon(name) {
  const svg = document.querySelector(".close svg").cloneNode(true);
  svg.querySelector("use").setAttribute("href", "#i-" + name);
  return svg;
}
function action(text, cls, click) {
  const button = node("button", cls, text);
  button.onclick = () => { close(); click?.(); };
  return button;
}
export function show(type, title, ...children) {
  const heading = node("h2", "", title);
  heading.id = "panel-title";
  heading.tabIndex = -1;
  panel.className = type;
  body.replaceChildren(heading, ...children);
  panel.showModal();
  heading.focus({ preventScroll: true });
  panel.scrollTop = 0;
}
export function setArt(art, scene) {
  art.hidden = scene < 0;
  art.style.setProperty("--x", (scene % 2) * 100 + "%");
  art.style.setProperty("--y", Math.floor(scene / 2) * 100 / 3 + "%");
}
export function setPortrait(image, slot) {
  image.style.setProperty("--portrait", slot * 50 + "%");
}

export function help() {
  const steps = node("ol", "instructions");
  for (const instruction of gujarati ? [
    "સાક્ષીનો સંકેત વાંચો. ત્રણે વ્યક્તિના શબ્દો સરખા છે, બોલવાની ઢબ જુદી છે.",
    "દરેક અવાજ સાંભળીને તેમાં કયો ભાવ સંભળાય છે તે પસંદ કરો.",
    "સંકેત સાથે મેળ ખાતી વ્યક્તિનો ફોટો પસંદ કરીને નિર્ણય આપો."
  ] : english ? [
    "Read the witness clue. All three suspects say the same words.",
    "Play each voice and tag the emotion you hear. Use keys 1, 2 and 3 to replay the clips.",
    "Tap the portrait that best fits the clue, then accuse. For a harder round, try a language you don’t speak."
  ] : [
    "गवाह का सुराग पढ़ें। तीनों के शब्द एक हैं, लेकिन अंदाज़ अलग है।",
    "हर आवाज़ सुनें और उसमें जो भावना सुनाई दे, उसे चुनें।",
    "जिसकी आवाज़ सुराग से मिलती है, उसकी तस्वीर चुनें और अपना फ़ैसला दर्ज करें।"
  ]) steps.append(node("li", "", instruction));
  show("help-panel", t("कैसे खेलें", "How to play", "કેવી રીતે રમવું"), steps, action(t("समझ गया", "Got it", "સમજાયું"), "pill primary"));
}

export function gallery(cases, current, results, choose) {
  const grid = node("div", "grid");
  for (const [index, item] of cases.entries()) {
    const card = action("", "case-tile", () => { if (item.id !== current) choose(item.id); });
    const art = node("span", "art");
    setArt(art, item.scene);
    card.append(art, node("span", "tile-title", title(item) + (document.getElementById("invitation").hidden ? "" : " · " + voiceName(item.lang))));
    if (results[item.id]) card.append(icon("check"));
    if (item.id === current) card.setAttribute("aria-current", "true");
    card.style.setProperty("--delay", index * .035 + "s");
    const completed = results[item.id] ? t(", पूरा", ", completed", ", પૂર્ણ") : "";
    card.setAttribute("aria-label", title(item) + completed);
    grid.append(card);
  }
  show("cases-panel", t("सभी मामले", "All cases", "બધા કેસ"), grid);
}

export function spokenMenu(choices, current, results, select) {
  const intro = node("p", "foreign", t(
    "सिर्फ़ आवाज़ और बयान की भाषा बदलें। सुराग और बाकी खेल हिन्दी में रहेंगे।",
    "Try “" + title(choices[0]) + "” in a language you don’t speak. This changes audio and the statement only. Your clues stay in English.",
    "ફક્ત અવાજ અને નિવેદનની ભાષા બદલાશે. સંકેત અને બાકી રમત ગુજરાતીમાં રહેશે."
  ));
  const list = node("div", "languages");
  for (const [i, item] of choices.entries()) {
    const [native] = languages[item.lang];
    const name = voiceName(item.lang);
    const button = action("", "variant", () => { if (item.id !== current) select(item.id); });
    const script = node("span", "", native);
    script.lang = item.lang;
    button.append(script, node("small", "", name));
    if (item.id === current) button.setAttribute("aria-current", "true");
    if (results[item.id]) button.append(icon("check"));
    button.style.setProperty("--delay", i * .035 + "s");
    list.append(button);
  }
  show("spoken-panel", t("भाषा बदलकर सुनें", "Foreign ear", "બીજી ભાષામાં સાંભળો"), intro, list);
}

const faces = {
  neutral: "M8 15h8", happy: "M8 14q4 5 8 0", sad: "M8 17q4-5 8 0",
  angry: "M8 16q4-3 8 0M6 7l4 2m4 0 4-2", afraid: "M10 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 7l2-1m6 0 2 1"
};
export function faceIcon(value) {
  const face = document.querySelector("#i-tag").cloneNode(true);
  face.querySelector("path").setAttribute("d", "M8 10h.1m7.8 0h.1" + faces[value]);
  const svg = icon("tag");
  svg.replaceChildren(...face.childNodes);
  svg.setAttribute("viewBox", "0 0 24 24");
  return svg;
}
export function tagVoice(id, options, selected, choose) {
  const list = node("div", "options");
  for (const value of options) {
    const choice = action(labels[value], "emotion", () => choose(value));
    choice.setAttribute("aria-pressed", selected === value);
    choice.prepend(faceIcon(value));
    if (selected === value) choice.append(icon("check"));
    list.append(choice);
  }
  show("tag-panel", t("आवाज़ " + id + " में क्या सुना?", "How did " + id + " sound?", id + " ના અવાજમાં શું સંભળાયું?"), list);
}

export function verdict(data, result, next, player, onForeign) {
  const hero = node("div", "spotlight");
  const top = node("div", "spotlight-top");
  const badge = node("span", "verdict-chip" + (result.correct ? " ok" : ""), result.correct ? t("सही पहचान", "Solved", "સાચો જવાબ") : t("चूक गए", "Missed", "ચૂક્યા"));
  badge.prepend(icon(result.correct ? "check" : "close"));
  top.append(node("p", "", t("असली गुनहगार", "The culprit", "જવાબદાર વ્યક્તિ")), badge);
  const image = node("span", "portrait");
  setPortrait(image, data.suspects.find(v => v.id === result.culprit).portrait);
  hero.append(top, image, node("strong", "", result.culprit),
    node("p", "", t("आपने चुना ", "You chose ", "તમારી પસંદગી ") + result.accused));
  const summary = node("p", "matched", t("आपने 3 में से " + result.matched + " भाव सही पहचाने।", "You matched " + result.matched + " of 3 emotions.", "તમે ૩માંથી " + result.matched + " ભાવ સાચા ઓળખ્યા."));
  const table = node("table", "comparison");
  const head = table.createTHead().insertRow();
  for (const label of gujarati ? ["અવાજ", "તમે સાંભળ્યું", "મૂળ ભાવ", ""] : english ? ["Voice", "You heard", "Intended", ""] : ["आवाज़", "आपने सुना", "दिया गया भाव", ""]) head.append(node("th", "", label));
  const rows = table.createTBody();
  const buttons = [];
  for (const {id} of data.suspects) {
    const row = rows.insertRow();
    row.insertCell().textContent = id;
    row.insertCell().textContent = labels[result.perceived[id]];
    const actual = row.insertCell();
    actual.textContent = labels[result.intended[id]];
    if (result.intended[id] === result.perceived[id]) actual.append(icon("check"));
    const replayCell = row.insertCell();
    const replay = node("button", "replay-btn");
    replay.type = "button";
    replay.setAttribute("aria-label", t("आवाज़ " + id + " फिर सुनें", "Replay voice " + id, "અવાજ " + id + " ફરી સાંભળો"));
    replay.append(icon("play"));
    replay.onclick = () => {
      buttons.forEach(b => b.classList.remove("playing"));
      if (player?.playOnly(id)) replay.classList.add("playing");
    };
    buttons.push(replay);
    replayCell.append(replay);
  }
  const proof = buildProofBox(result, labels);
  const scores = () => document.getElementById("score").click();
  const advance = action(next ? t("अगला मामला", "Next case", "આગલો કેસ") :
    t("स्कोर देखें और साझा करें", "See & share score", "સ્કોર જુઓ અને શેર કરો"), "pill primary", next || scores);
  advance.append(icon("arrow"));
  const parts = [hero, summary, table];
  if (proof) parts.push(proof);
  parts.push(advance);
  if (onForeign) {
    parts.push(action(t("दूसरी भाषा में आज़माएँ", "Try this case in another language", "આ કેસ બીજી ભાષામાં અજમાવો"), "pill foreign-cta", onForeign));
  }
  const extra = action(next ? t("स्कोर साझा करें", "Share score", "સ્કોર શેર કરો") :
    t("सभी मामले देखें", "All cases", "બધા કેસ"), "pill score-cta",
    next ? scores : () => document.getElementById("cases").click());
  parts.push(extra);
  show("reveal", result.correct ? t("सही पहचाना!", "Case solved!", "સાચી પસંદગી!") : t("इस बार चूक गए", "Not this time", "આ વખતે ચૂક્યા"), ...parts);
}
