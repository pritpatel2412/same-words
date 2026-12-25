export const english = sessionStorage.getItem("ui") === "en";
export const t = (hi, en) => english ? en : hi;
export const languages = {
  "hi-IN": ["हिन्दी", "Hindi"], "gu-IN": ["ગુજરાતી", "Gujarati"], "ta-IN": ["தமிழ்", "Tamil"],
  "mr-IN": ["मराठी", "Marathi"], "bn-IN": ["বাংলা", "Bengali"], "te-IN": ["తెలుగు", "Telugu"],
  "kn-IN": ["ಕನ್ನಡ", "Kannada"], "ml-IN": ["മലയാളം", "Malayalam"], "pa-IN": ["ਪੰਜਾਬੀ", "Punjabi"],
  "od-IN": ["ଓଡ଼ିଆ", "Odia"]
};

const stories = [
  ["The park bench", "Grandpa’s hat vanished after the picnic. One of the three people by the bench moved it."],
  ["The last bus", "A bag disappeared from the seat just before the bus arrived. Only three passengers were waiting."],
  ["The offering", "Grandma returned from prayers to find the plate of sweets missing. One of three visitors took it."],
  ["The market bag", "A cloth bag disappeared from the counter as the shopkeeper turned away. Three customers stood nearby."],
  ["After the match", "Someone took the ball from under the tree. Only three players stayed behind after the game."],
  ["The cinema coat", "The lights came on at intermission. A coat was gone. Only three people sat in the row."],
  ["The river steps", "Someone took a water bottle from a stone on the riverbank. Three people walked past it that morning."],
  ["The window table", "By the last sip of tea, a pair of glasses had gone missing. One of three people nearby had moved them."]
];
const clues = {
  "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने बिल्कुल सपाट और सहज आवाज़ में जवाब दिया।": "A witness heard the person responsible answer in a flat, neutral voice.",
  "गवाह ने बताया कि ज़िम्मेदार व्यक्ति की आवाज़ में खुशी साफ़ सुनाई दी।": "A witness heard unmistakable joy in the culprit’s voice.",
  "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने उदास आवाज़ में जवाब दिया।": "A witness said the person responsible sounded sad.",
  "गवाह ने बताया कि जवाब देते समय ज़िम्मेदार व्यक्ति की आवाज़ डर से काँप रही थी।": "A witness heard the culprit’s voice tremble with fear.",
  "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने गुस्से में जवाब दिया।": "A witness heard the person responsible answer in anger."
};

export const title = item => english && stories[item.scene] ? stories[item.scene][0] : item.title;

export function sceneText(data, number, total, variants) {
  const id = name => document.getElementById(name);
  const pad = n => String(n).padStart(2, "0");
  id("counter").textContent = t("मामला ", "Case ") + pad(number) + " / " + pad(total);
  id("case-title").textContent = title(data);
  id("case-story").textContent = t(data.story, stories[data.scene]?.[1] ?? data.story);
  id("evidence").textContent = t(data.evidence, clues[data.evidence.normalize("NFC")] ?? data.evidence);
  id("sentence").textContent = "“" + data.sentence + "”";
  id("sentence").lang = data.lang;
  id("language").hidden = variants.length < 2;
  id("language").querySelector("span").textContent = languages[data.lang]?.[1] ?? data.lang;
  id("language").setAttribute("aria-label", t("आवाज़ की भाषा ", "Spoken language ") + id("language").textContent);
}
export function setupLocale() {
  if (!english) return;
  document.documentElement.lang = "en";
  const $ = selector => document.querySelector(selector);
  $("nav").setAttribute("aria-label", "Game");
  $("#help").setAttribute("aria-label", "How to play");
  $("#help span").textContent = "How to play";
  $("#cases span").textContent = "Cases";
  $("#interface").textContent = "हिंदी";
  $("#interface").setAttribute("aria-label", "Switch interface to Hindi");
  $("#load").textContent = "Opening the case…";
  $("#retry").textContent = "Try again";
  $(".lineup").setAttribute("aria-label", "Suspects’ statements");
  $("#shared").textContent = "Shared statement";
  $("#listen-all span").textContent = "Play all";
  $(".close").setAttribute("aria-label", "Close");
  $("#consent").textContent = "AI-generated voices. Anonymous guesses are saved for research.";
}
