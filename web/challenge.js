import { gujarati, t, ui } from "./locale.js?v=15";
import { node, show } from "./panels.js?v=15";
import { paintScore } from "./score-art.js?v=15";

const requested = new URLSearchParams(location.search).get("play") || "";
const ids = /^c\d{2}(\.c\d{2}){0,98}$/.test(requested) ? [...new Set(requested.split("."))] : [];
const get = id => document.getElementById(id);
let active = [];
export function caseList(inventory) {
  active = ids.map(id => inventory.find(item => item.id === id)).filter(Boolean);
  const normal = inventory.filter(item => item.lang === (gujarati ? "gu-IN" : "hi-IN"));
  if (active.length !== ids.length) active = [];
  get("invitation").hidden = !active.length;
  const fromWars = active.length === 1 && location.hash === "#language-wars";
  get("invitation").querySelector("span").textContent =
    fromWars ? t("भाषा जंग", "Language Wars", "ભાષા જંગ") : t("दोस्त की चुनौती", "Friend challenge", "મિત્રનો પડકાર");
  const back = get("invitation").querySelector("a");
  back.textContent = fromWars ? t("टीम रैंक", "Team standings", "ટીમ રેન્ક") : t("पूरा खेल", "Full game", "આખી રમત");
  back.href = fromWars ? "/language-wars" : (ui === "hi" ? "/" : "/?ui=" + ui);
  get("language").hidden = active.length > 0;
  return active.length ? active : normal.sort((a, b) => a.base.localeCompare(b.base));
}

export function initialCase(cases, inventory, id, results) {
  if (id) return id;
  if (active.length) return (active.find(item => !results[item.id]) || active[0]).id;
  const previous = sessionStorage.getItem("current-case");
  const pool = sessionStorage.getItem("foreign-ear") === previous ? inventory : cases;
  return (pool.find(item => item.id === previous) || cases[0]).id;
}

export function wireScore(session, results, player, inventory) {
  const rounds = (active.length ? active : inventory).map(item => item.id).filter(id => results[id]);
  get("score").textContent = t("स्कोर", "Score", "સ્કોર") + (rounds.length ? " · " + rounds.length : "");
  get("score").onclick = () => {
    player.stop();
    showScore(session, rounds);
  };
  get("report").textContent = t("सुनने की रिपोर्ट", "Perception report", "શ્રવણ અહેવાલ");
}

function chip(label, handler) {
  const button = node("button", "pill", label);
  button.onclick = handler;
  return button;
}
async function showScore(session, rounds) {
  const space = node("div", "score-space");
  const feedback = node("p", "share-status", t("स्कोर खुल रहा है…", "Loading score…", "સ્કોર ખૂલી રહ્યો છે…"));
  feedback.setAttribute("role", "status");
  show("score-panel", t("आपका स्कोर", "Your score", "તમારો સ્કોર"), space, feedback);
  if (!rounds.length) {
    feedback.textContent = t("स्कोर पाने के लिए एक मामला हल करें।", "Finish a round to unlock your scorecard.", "સ્કોર માટે એક કેસ પૂરો કરો.");
    return;
  }
  try {
    const response = await fetch("/api/score", {
      method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({session, rounds})
    });
    if (!response.ok) throw new Error();
    const score = await response.json();
    if (!score.played) throw new Error();
    const challenge = new URL("/", location.origin);
    challenge.searchParams.set("play", score.rounds.join("."));
    challenge.searchParams.set("ui", ui);
    const text = t("मैंने सिर्फ़ आवाज़ से ", "I solved ", "મેં ફક્ત અવાજથી ") +
      score.solved + "/" + score.played +
      t(" मामले हल किए। क्या आप मेरा स्कोर हरा सकते हैं?", " by ear in Same Words. Can you beat me?", " કેસ ઉકેલ્યા. શું તમે મારો સ્કોર હરાવી શકશો?");
    const graphic = await paintScore(score);
    const link = node("a", "pill", t("कार्ड सहेजें", "Save card", "કાર્ડ સાચવો"));
    link.download = "same-words-score.png";
    link.href = graphic.toDataURL("image/png");
    const controls = node("div", "share-row");
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(text + "\n" + challenge.href);
        feedback.textContent = t("चुनौती का लिंक कॉपी हो गया।", "Challenge link copied.", "પડકારની લિંક કૉપી થઈ.");
      } catch {
        feedback.textContent = text + " " + challenge.href;
      }
    };
    const share = chip(t("दोस्त को चुनौती दें", "Challenge a friend", "મિત્રને પડકારો"), async () => {
      if (!navigator.share) return copy();
      try {
        await navigator.share({title: "Same Words", text, url: challenge.href});
      } catch (error) {
        if (error.name !== "AbortError") await copy();
      }
    });
    share.classList.add("primary");
    controls.append(chip(t("लिंक कॉपी करें", "Copy link", "લિંક કૉપી કરો"), copy), link);
    space.append(graphic, share, controls);
    feedback.textContent = t("दोस्त को यही मामले मिलेंगे। जवाब गुप्त रहेंगे।",
      "Your friend gets the same rounds. Your answers stay private.", "મિત્રને એ જ કેસ મળશે. તમારા જવાબો ગુપ્ત રહેશે.");
  } catch {
    feedback.textContent = t("स्कोर नहीं मिला। फिर कोशिश करें।", "Score unavailable. Try again.", "સ્કોર મળ્યો નથી. ફરી પ્રયાસ કરો.");
  }
}
