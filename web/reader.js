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
    const n = result.listeners.n;
    const covered = result.covered_rounds;
    const coverage = document.getElementById("reader-coverage");
    if (Number.isInteger(covered)) {
      const cases = result.reader.n === 1 ? "case" : "cases";
      const guesses = n === 1 ? "first guess" : "first guesses";
      coverage.textContent = `${n} ${guesses} across ${covered} of ${result.reader.n} Hindi ${cases}`;
      coverage.hidden = false;
    }
    chart.replaceChildren(
      displayScore("The Reader · text only", result.reader),
      displayScore("Players · audio + clue", result.listeners),
      bar("Random guess", result.chance, "33.3%", true)
    );
    const model = result.model === "gemma4" ? "Gemma 4 31B" : result.model;
    method.textContent = model + " on Token Factory guessed once per case. The three transcripts are identical, " +
      "so text alone gives no clue. Players hear the voices and get a witness clue. " +
      (n > covered ? "Each first guess counts, so popular cases carry more weight. " : "") +
      "The model sample is small.";
    method.hidden = false;
    document.getElementById("reader-report").hidden = false;
  } catch {
    chart.textContent = "Comparison unavailable. Refresh to try again.";
  }
}

load();

async function loadDuel() {
  const sample = document.getElementById("duel-sample");
  const bars = document.getElementById("duel-bars");
  try {
    const response = await fetch("/api/duel/stats", { cache: "no-store" });
    if (!response.ok) throw Error();
    const stats = await response.json();
    if (stats.total_votes === 0) {
      sample.textContent = "No votes yet. Invite a friend to judge a pair. Results appear after the first vote.";
      return;
    }
    bars.replaceChildren(
      displayScore("Emotion · human", stats.human),
      displayScore("Emotion · AI", stats.bulbul),
      displayScore("Spotted the human", stats.spotted_human)
    );
    sample.textContent = "First votes per session and active duel. Identifying the human is scored separately." +
      (stats.human.early ? " Early signal." : "");
  } catch {
    sample.textContent = "Duel results are unavailable. You can still open the arena.";
  }
}

loadDuel();
