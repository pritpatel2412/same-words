const panel = document.getElementById("panel");
const body = document.getElementById("panel-body");
const close = () => panel.close();
panel.querySelector(".close").onclick = close;
panel.onclick = event => { if (event.target === panel) close(); };
export const labels = {
  neutral: "सहज", happy: "खुशी", sad: "उदासी", afraid: "डर", angry: "गुस्सा"
};

function node(tag, cls, text) {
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
function show(type, title, ...children) {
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
  for (const instruction of [
    "गवाह का सुराग पढ़ें। तीनों के शब्द एक हैं, लेकिन अंदाज़ अलग है।",
    "हर आवाज़ सुनें और उसमें जो भावना सुनाई दे, उसे चुनें।",
    "जिसकी आवाज़ सुराग से मिलती है, उसकी तस्वीर चुनें और अपना फ़ैसला दर्ज करें।"
  ]) steps.append(node("li", "", instruction));
  show("help-panel", "कैसे खेलें", steps, action("समझ गया", "pill primary"));
}

export function gallery(cases, current, results, choose) {
  const grid = node("div", "grid");
  for (const [index, item] of cases.entries()) {
    const card = action("", "case-tile", () => { if (item.id !== current) choose(item.id); });
    const art = node("span", "art");
    setArt(art, item.scene);
    card.append(art, node("span", "tile-title", item.title));
    if (results[item.id]) card.append(icon("check"));
    if (item.id === current) card.setAttribute("aria-current", "true");
    card.style.setProperty("--delay", index * .035 + "s");
    const completed = results[item.id] ? ", पूरा" : "";
    card.setAttribute("aria-label", item.title + completed);
    grid.append(card);
  }
  show("cases-panel", "सभी मामले", grid);
}

const faces = {
  neutral: "M8 15h8", happy: "M8 14q4 5 8 0", sad: "M8 17q4-5 8 0",
  angry: "M8 16q4-3 8 0M6 7l4 2m4 0 4-2", afraid: "M10 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 7l2-1m6 0 2 1"
};
export function tagVoice(id, options, selected, choose) {
  const list = node("div", "options");
  for (const value of options) {
    const choice = action(labels[value], "emotion", () => choose(value));
    choice.setAttribute("aria-pressed", selected === value);
    const face = document.querySelector("#i-tag").cloneNode(true);
    face.querySelector("path").setAttribute("d", "M8 10h.1m7.8 0h.1" + faces[value]);
    const svg = icon("tag");
    svg.replaceChildren(...face.childNodes);
    svg.setAttribute("viewBox", "0 0 24 24");
    choice.prepend(svg);
    if (selected === value) choice.append(icon("check"));
    list.append(choice);
  }
  show("tag-panel", "आवाज़ " + id + " में क्या सुना?", list);
}

export function verdict(data, result, next) {
  const hero = node("div", "spotlight");
  const image = node("span", "portrait");
  setPortrait(image, data.suspects.find(v => v.id === result.culprit).portrait);
  hero.append(image, node("p", "", "असली गुनहगार"), node("strong", "", result.culprit),
    node("p", "", "आपने चुना " + result.accused));
  const summary = node("p", "matched", "आपने 3 में से " + result.matched + " भाव सही पहचाने।");
  const table = node("table", "comparison");
  const head = table.createTHead().insertRow();
  for (const label of ["आवाज़", "आपने सुना", "दिया गया भाव"]) head.append(node("th", "", label));
  const rows = table.createTBody();
  for (const {id} of data.suspects) {
    const row = rows.insertRow();
    row.insertCell().textContent = id;
    row.insertCell().textContent = labels[result.perceived[id]];
    const actual = row.insertCell();
    actual.textContent = labels[result.intended[id]];
    if (result.intended[id] === result.perceived[id]) actual.append(icon("check"));
  }
  const advance = action(next ? "अगला मामला" : "सभी मामले देखें", "pill primary", next ||
    (() => document.getElementById("cases").click()));
  advance.append(icon("arrow"));
  show("reveal", result.correct ? "सही पहचाना!" : "इस बार चूक गए", hero, summary, table, advance);
}
