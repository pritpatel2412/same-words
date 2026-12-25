const token = window.location.hash.slice(1);
const trial = document.querySelector("#trial");
const heading = document.querySelector("#heading");
const intro = document.querySelector("#intro");
const counter = document.querySelector("#counter");
const progress = document.querySelector("#progress");
const recording = document.querySelector("#recording");
const form = document.querySelector("#label-form");
const options = document.querySelector("#options");
const submit = document.querySelector("#submit");
const status = document.querySelector("#status");
let clipId;
let clipUrl;

async function request(path, init = {}) {
  const response = await fetch(`/killtest/${path}`, {
    ...init,
    headers: { "X-Listener-Token": token, ...init.headers },
    cache: "no-store",
  });
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}));
    throw new Error(typeof detail === "string" ? detail : "The listening test could not load. Try again.");
  }
  return response;
}

async function show(next) {
  recording.pause();
  recording.removeAttribute("src");
  recording.load();
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = undefined;
  clipId = next.clip_id;
  submit.disabled = true;
  options.replaceChildren();
  if (!clipId) {
    trial.hidden = true;
    heading.textContent = "All clips labeled.";
    intro.textContent = `Your ${next.total} answers are saved. Thanks for listening.`;
    heading.tabIndex = -1;
    heading.focus();
    return;
  }

  trial.hidden = false;
  counter.textContent = `Clip ${next.answered + 1} of ${next.total}`;
  progress.max = next.total;
  progress.value = next.answered;
  const audio = await request(`audio/${clipId}`);
  clipUrl = URL.createObjectURL(await audio.blob());
  recording.src = clipUrl;

  for (const value of next.options) {
    const option = document.createElement("label");
    option.className = "option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "label";
    radio.value = value;
    const text = document.createElement("span");
    text.textContent = value;
    option.append(radio, text);
    options.append(option);
  }
}

form.addEventListener("change", () => { submit.disabled = false; });
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const label = new FormData(form).get("label");
  if (!label || !clipId || submit.disabled) return;
  submit.disabled = true;
  form.querySelector("fieldset").disabled = true;
  status.textContent = "";
  try {
    const response = await request("label", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clip_id: clipId, label }),
    });
    await show(await response.json());
    if (clipId) recording.focus();
  } catch (error) {
    status.textContent = error.message + " Reload to resume from your saved answers.";
    submit.disabled = !form.querySelector(":checked");
  } finally {
    form.querySelector("fieldset").disabled = false;
  }
});

async function start() {
  status.textContent = "Loading your listening test…";
  try {
    const response = await request("session");
    await show(await response.json());
    status.textContent = "";
  } catch (error) {
    status.textContent = error.message;
  }
}

start();
