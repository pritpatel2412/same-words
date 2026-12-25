import { languages } from "./locale.js";

const teams = document.getElementById("wars-teams");
const status = document.getElementById("wars-status");
const method = document.getElementById("wars-method");
const percent = value => (value * 100).toFixed(1) + "%";

function element(tag, className, text) {
  const item = document.createElement(tag);
  item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function teamRow(team) {
  const [native, english] = languages[team.language] || [team.language, team.language];
  const row = element("li", "war-team");
  const rank = element("span", "team-rank", team.rank ? String(team.rank) : "—");
  rank.setAttribute("aria-label", team.rank ? "Rank " + team.rank : "Unranked");
  const name = element("div", "team-name");
  const script = element("strong", "", native);
  script.lang = team.language;
  name.append(script, element("small", "", english));
  const {hits, n, interval} = team.solve;
  const stats = element("div", "team-stats");
  stats.append(
    element("strong", "", n ? hits + "/" + n + " solved" : "No guesses"),
    element("small", "", interval ? "95% CI " + interval.map(percent).join("–") : "Awaiting first play")
  );
  const play = element("a", "pill team-play", "Play");
  play.href = "/?ui=en&play=" + encodeURIComponent(team.case_id) + "#language-wars";
  play.setAttribute("aria-label", "Play the park-bench case in " + english);
  row.append(rank, name, stats, play);
  return row;
}

async function load() {
  try {
    const response = await fetch("/api/language-wars");
    if (!response.ok) throw Error();
    const data = await response.json();
    teams.replaceChildren(...data.teams.map(teamRow));
    const guesses = data.teams.reduce((total, team) => total + team.solve.n, 0);
    status.textContent = guesses === 1 ? "1 first guess" : guesses + " first guesses";
    method.textContent = "Each team plays the same mystery in a different language. Your first verdict per language counts. " +
      "Teams are ranked by solve rate after " + data.min_guesses +
      " guesses. Confidence intervals are descriptive. Differences can reflect the players or performances in each round.";
    method.hidden = false;
  } catch {
    status.textContent = "Standings could not load. Refresh to try again.";
  }
}

load();
