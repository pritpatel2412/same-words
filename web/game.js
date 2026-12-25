const labels = { neutral: "सहज", happy: "खुश", sad: "उदास", afraid: "डरा हुआ", angry: "गुस्से में" };
const byId = (id) => document.getElementById(id);
const form = byId("guess-form");
const voices = byId("voices");
const picker = byId("case-select");
const result = byId("reveal");
const status = byId("game-status");
const accuse = byId("accuse");
const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
sessionStorage.setItem("same-words-session", session);
let active;

async function api(path, init) {
  const response = await fetch(`/api/${path}`, init);
  if (!response.ok) throw new Error("मामला नहीं खुल सका। फिर से कोशिश करें।");
  return response.json();
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function voiceCard({ id, audio_url }, options) {
  const card = element("div");
  card.className = "voice";
  const audio = element("audio");
  audio.preload = "none";
  audio.src = audio_url;
  const play = element("button", "▶");
  play.type = "button";
  play.className = "play";
  const resetPlay = () => {
    play.textContent = "▶";
    play.setAttribute("aria-label", `संदिग्ध ${id} को सुनें`);
  };
  resetPlay();
  for (const event of ["pause", "ended"]) audio.addEventListener(event, resetPlay);
  play.addEventListener("click", async () => {
    if (!audio.paused) { audio.pause(); return; }
    for (const other of voices.querySelectorAll("audio")) { if (other !== audio) other.pause(); }
    try {
      await audio.play();
      play.textContent = "Ⅱ";
      play.setAttribute("aria-label", `संदिग्ध ${id} की आवाज़ रोकें`);
      status.textContent = "";
    } catch {
      status.textContent = "आवाज़ नहीं चल सकी। फिर से कोशिश करें।";
    }
  });
  const label = element("strong", `संदिग्ध ${id}`);
  const selection = element("select");
  selection.name = id;
  selection.setAttribute("aria-label", `संदिग्ध ${id} की भावना`);
  selection.add(new Option("भाव चुनें", ""));
  for (const value of options) selection.add(new Option(labels[value], value));
  card.append(play, label, selection, audio);
  return card;
}

function suspectOption(id) {
  const option = element("label");
  option.className = "option";
  const radio = element("input");
  radio.type = "radio";
  radio.name = "suspect";
  radio.value = id;
  option.append(radio, element("span", `संदिग्ध ${id}`));
  return option;
}

async function showCase(id) {
  for (const audio of voices.querySelectorAll("audio")) audio.pause();
  active = null;
  accuse.disabled = true;
  result.hidden = true;
  byId("case").hidden = true;
  status.textContent = "मामला खुल रहा है…";
  try {
    const data = await api(`cases/${id}`);
    if (picker.value !== id) return;
    active = data;
    byId("case-title").textContent = active.title;
    byId("case-story").textContent = active.story;
    byId("sentence").textContent = active.sentence;
    byId("evidence").textContent = active.evidence;
    voices.replaceChildren(...active.suspects.map((suspect) => voiceCard(suspect, active.options)));
    byId("suspect-options").replaceChildren(...active.suspects.map(({ id }) => suspectOption(id)));
    byId("case").hidden = false;
    status.textContent = "";
  } catch (error) {
    status.textContent = error.message;
  }
}

function ready() {
  const fields = new FormData(form);
  return active && fields.get("suspect") && active.suspects.every(({ id }) => fields.get(id));
}

form.addEventListener("change", () => { accuse.disabled = !ready(); });
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (accuse.disabled || !ready()) return;
  const current = active;
  const fields = new FormData(form);
  accuse.disabled = true;
  picker.disabled = true;
  try {
    const reveal = await api("guess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session, case_id: current.id, suspect: fields.get("suspect"),
        perceived: Object.fromEntries(current.suspects.map(({ id }) => [id, fields.get(id)])),
      }),
    });
    form.querySelectorAll("input, select").forEach((field) => { field.disabled = true; });
    byId("reveal-title").textContent = reveal.correct ? "सही पहचाना।" : `संदिग्ध ${reveal.culprit} ज़िम्मेदार था।`;
    byId("reveal-detail").textContent = `आपका चुनाव: ${reveal.accused}। सही जवाब: ${reveal.culprit}।`;
    byId("reveal-labels").replaceChildren(...Object.entries(reveal.intended).map(([id, emotion]) =>
      element("li", `संदिग्ध ${id} · दी गई भावना: ${labels[emotion]} · आपने सुना: ${labels[reveal.perceived[id]]}`)));
    result.hidden = false;
    byId("reveal-title").focus();
    status.textContent = "";
  } catch (error) {
    status.textContent = error.message;
    accuse.disabled = !ready();
  } finally {
    picker.disabled = false;
  }
});

picker.addEventListener("change", () => showCase(picker.value));
byId("next-case").addEventListener("click", () => {
  picker.selectedIndex = (picker.selectedIndex + 1) % picker.options.length;
  showCase(picker.value);
});

async function start() {
  try {
    const cases = await api("cases");
    if (!cases.length) {
      status.textContent = "कोई मामला अभी उपलब्ध नहीं है।";
      return;
    }
    for (const item of cases) picker.add(new Option(item.title, item.id));
    byId("case-menu").hidden = false;
    await showCase(picker.value);
  } catch (error) {
    status.textContent = error.message;
  }
}

start();
