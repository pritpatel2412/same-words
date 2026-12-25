const chart = document.getElementById("chance-compare");
const method = document.getElementById("reader-method");

function bar(label, score, caption, muted = false) {
  const row = document.createElement("div");
  row.className = "cc-row";
  const labels = document.createElement("div");
  const title = document.createElement("span");
  title.textContent = label;
  const count = document.createElement("span");
  count.textContent = caption;
  labels.append(title, count);
  const track = document.createElement("div");
  track.className = "track";
  track.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  fill.className = muted ? "fill dim" : "fill";
  fill.style.width = (100 * score).toFixed(1) + "%";
  track.append(fill);
  row.append(labels, track);
  return row;
}

function displayScore(name, metric) {
  const percent = metric.n ? metric.hits / metric.n : 0;
  const note = metric.n ? (percent * 100).toFixed(1) + "% · " + metric.hits + "/" + metric.n : "Awaiting first guesses";
  return bar(name, percent, note);
}

async function load() {
  try {
    const response = await fetch("/api/reader");
    if (!response.ok) throw Error();
    const result = await response.json();
    if (!result) {
      chart.textContent = "No transcript-only run has been published.";
      return;
    }
    chart.replaceChildren(
      displayScore("The Reader · text only", result.reader),
      displayScore("Players · audio + clue", result.listeners),
      bar("Random guess", result.chance, "33.3%", true)
    );
    const model = result.model === "gemma4" ? "Gemma 4 31B" : result.model;
    method.textContent = model + " on Token Factory received the same Hindi transcript for A, B and C in each round. " +
      "The identical words give it no way to tell the suspects apart. Players receive voices and a witness clue. " +
      "The comparison uses the same eight rounds and live first guesses. The model sample is small.";
    method.hidden = false;
  } catch {
    chart.textContent = "Comparison unavailable. Refresh to try again.";
  }
}

load();
