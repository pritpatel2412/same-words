// What Gave It Away? — interactive single-cue A/B perception widget inside /lab.
const root = document.getElementById("cue-lab");
if (root) {
  const session = sessionStorage.getItem("same-words-session") ?? crypto.randomUUID();
  sessionStorage.setItem("same-words-session", session);
  const pct = v => (v * 100).toFixed(0) + "%";
  const node = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };

  async function renderStats(box, stats) {
    if (!stats) return;
    box.replaceChildren(...stats.cues.map(c => {
      const row = node("div", "cue-stat-row");
      const track = node("div", "track");
      const fill = node("span", "fill");
      fill.style.width = c.n ? (100 * c.hits / c.n).toFixed(1) + "%" : "0%";
      track.append(fill);
      row.append(
        node("span", "", c.label),
        track,
        node("span", "", c.n ? `${pct(c.hits / c.n)} (n=${c.n})` : "0 votes"),
      );
      return row;
    }));
  }

  async function loadPair(caseId = "") {
    const q = new URLSearchParams({ session });
    if (caseId) q.set("case_id", caseId);
    const res = await fetch("/api/cues/next?" + q);
    if (!res.ok) { root.textContent = "Cue pairs unavailable on this deployment."; return; }
    const pair = await res.json();
    const wrap = node("div", "cues-box");
    const head = node("div");
    head.append(node("h3", "", pair.question), node("p", "muted", `“${pair.sentence}” (same speaker, one setting varied)`));
    const grid = node("div", "cue-pair");
    const status = node("p", "status-msg");
    const statsBox = node("div", "cue-bars");
    const nextBtn = node("button", "pill", "Next cue →");
    nextBtn.hidden = true;
    nextBtn.onclick = () => loadPair();
    const audios = {};
    const cards = {};

    for (const side of ["A", "B"]) {
      const card = node("div", "cue-side");
      const badge = node("span", "badge-slot", `Clip ${side}`);
      const audio = new Audio(side === "A" ? pair.clip_a_url : pair.clip_b_url);
      audios[side] = audio;
      const play = node("button", "play-circle", "▶");
      play.setAttribute("aria-label", `Play clip ${side}`);
      play.onclick = () => {
        const other = audios[side === "A" ? "B" : "A"];
        other.pause();
        if (audio.paused) { audio.currentTime = 0; audio.play(); play.classList.add("playing"); }
        else { audio.pause(); play.classList.remove("playing"); }
      };
      audio.onended = () => play.classList.remove("playing");
      const pick = node("button", "pill cue-pick", `Pick ${side}`);
      pick.onclick = async () => {
        pick.disabled = true;
        const vr = await fetch("/api/cues/vote", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session, pair_id: pair.pair_id, picked: side }),
        });
        const rev = await vr.json();
        grid.querySelectorAll(".pill").forEach(b => { b.disabled = true; });
        for (const s of ["A", "B"]) {
          const isEd = s === rev.edited_side;
          cards[s].classList.add("win", isEd ? "edited" : "raw");
          cards[s].querySelector(".badge-slot").textContent = isEd ? `EDITED (${rev.label})` : "ORIGINAL";
        }
        status.textContent = `${rev.chose_edited ? "You spotted the cue! " : "The original won your ear. "}${rev.description}`;
        renderStats(statsBox, rev.stats);
        nextBtn.hidden = false;
      };
      card.append(badge, play, pick);
      cards[side] = card;
      grid.append(card);
    }

    const sres = await fetch("/api/cues/stats");
    if (sres.ok) renderStats(statsBox, await sres.json());
    wrap.append(head, grid, status, nextBtn, statsBox);
    root.replaceChildren(wrap);
  }

  loadPair(new URLSearchParams(location.search).get("case") || "");
}
