const selected = new URLSearchParams(location.search).get("ui") || "hi";
export const ui = ["hi", "gu", "en"].includes(selected) ? selected : "hi";
export const english = ui === "en";
export const gujarati = ui === "gu";
export const t = (hi, en, gu) => english ? en : gujarati ? gu : hi;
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

const gujaratiScenes = [
  ["બગીચાની બેન્ચ", "પિકનિક પછી દાદાની ટોપી ગાયબ થઈ ગઈ. બેન્ચ પાસે ઊભેલી ત્રણ વ્યક્તિઓમાંથી કોઈ એકે તે ખસેડી હતી."],
  ["છેલ્લી બસ", "બસ આવવાની થોડી વાર પહેલાં જ બેઠક પર મૂકેલી બૅગ ગાયબ થઈ ગઈ. ત્યાં ફક્ત ત્રણ મુસાફરો હતા."],
  ["પ્રસાદની થાળી", "આરતી પછી દાદી પાછાં આવ્યાં ત્યારે મીઠાઈની થાળી ત્યાં નહોતી. ત્રણમાંથી કોઈ એક વ્યક્તિ તે લઈ ગઈ હતી."],
  ["બજારની થેલી", "દુકાનદાર પાછળ ફર્યો એટલામાં કાઉન્ટર પરની કપડાની થેલી ગાયબ થઈ ગઈ. સામે ત્રણ ગ્રાહકો હતા."],
  ["મેદાનનું રહસ્ય", "રમત પૂરી થઈ ત્યારે દડો ઝાડ પાસે હતો. છેલ્લે નીકળેલા ત્રણ ખેલાડીઓમાંથી કોઈ એક તેને લઈ ગયું."],
  ["સિનેમાનો કોટ", "ફિલ્મના વિરામમાં લાઇટ થઈ ત્યારે બેઠક પરથી કોટ ગાયબ હતો. એ હરોળમાં ફક્ત ત્રણ લોકો બેઠા હતા."],
  ["ઘાટનાં પગથિયાં", "સવારે ઘાટ પર પથ્થર પાસે મૂકેલી પાણીની બોટલ કોઈ લઈ ગયું. ત્યાંથી ત્રણ લોકો પસાર થયા હતા."],
  ["બારી પાસેનું ટેબલ", "ચા પૂરી થઈ ત્યાં સુધીમાં ટેબલ પરથી ચશ્માં ગાયબ થઈ ગયાં. નજીક બેઠેલી ત્રણ વ્યક્તિઓમાંથી કોઈ એકે તે ખસેડ્યાં હતાં."]
];
const gujaratiClues = [
  "સાક્ષીએ કહ્યું કે જવાબદાર વ્યક્તિએ એકદમ સપાટ અને સહજ અવાજે જવાબ આપ્યો હતો.",
  "સાક્ષીએ કહ્યું કે જવાબદાર વ્યક્તિના અવાજમાં ખુશી સ્પષ્ટ સંભળાતી હતી.",
  "સાક્ષીએ કહ્યું કે જવાબદાર વ્યક્તિએ ઉદાસ અવાજે જવાબ આપ્યો હતો.",
  "સાક્ષીએ કહ્યું કે જવાબ આપતી વખતે જવાબદાર વ્યક્તિનો અવાજ ડરથી ધ્રૂજતો હતો.",
  "સાક્ષીએ કહ્યું કે જવાબદાર વ્યક્તિએ ગુસ્સામાં જવાબ આપ્યો હતો."
];
const scene = item => (gujarati ? gujaratiScenes : stories)[item.scene];
export const title = item => ui === "hi" ? item.title : (scene(item)?.[0] || item.title);
const clueMap = new Map(Object.entries(clues).map(([hi, en], index) => [
  hi.normalize("NFC"), t(hi, en, gujaratiClues[index])
]));
const voiceNames = {
  hi: ["हिन्दी", "गुजराती", "तमिल", "मराठी", "बंगाली", "तेलुगु", "कन्नड़", "मलयालम", "पंजाबी", "ओड़िया"],
  gu: ["હિન્દી", "ગુજરાતી", "તમિલ", "મરાઠી", "બંગાળી", "તેલુગુ", "કન્નડ", "મલયાલમ", "પંજાબી", "ઓડિયા"]
};
export const voiceName = lang => english ? languages[lang]?.[1] : voiceNames[ui][Object.keys(languages).indexOf(lang)];

export function sceneText(data, number, total, variants) {
  const id = name => document.getElementById(name);
  const pad = n => String(n).padStart(2, "0");
  id("counter").textContent = t("मामला ", "Case ", "કેસ ") + pad(number) + " / " + pad(total);
  id("case-title").textContent = title(data);
  id("case-story").textContent = ui === "hi" ? data.story : (scene(data)?.[1] ?? data.story);
  id("evidence").textContent = clueMap.get(data.evidence.normalize("NFC")) ?? data.evidence;
  id("sentence").textContent = "“" + data.sentence + "”";
  id("sentence").lang = data.lang;
  id("language").disabled = variants.length < 2;
  id("language").querySelector("span").textContent = t("आवाज़ · ", "Audio · ", "અવાજ · ") + (voiceName(data.lang) || data.lang);
  id("language").setAttribute("aria-label", id("language").textContent.trim());
}
export function setupLocale() {
  document.documentElement.lang = ui;
  try { localStorage.setItem("sw-ui", ui); } catch { /* ignore */ }
  const $ = selector => document.querySelector(selector);
  $("#interface").value = ui;
  $("#interface").setAttribute("aria-label", t("खेल की भाषा", "Interface language", "રમતની ભાષા"));
  $("nav").setAttribute("aria-label", t("खेल", "Game", "રમત"));
  const help = t("कैसे खेलें", "How to play", "કેવી રીતે રમવું");
  $("#help").setAttribute("aria-label", help);
  $("#help span").textContent = help;
  $("#cases span").textContent = t("मामले", "Cases", "કેસ");
  $("#score").textContent = t("स्कोर", "Score", "સ્કોર");
  $("#accuse span").textContent = t("फ़ैसला दर्ज करें", "Accuse", "નિર્ણય આપો");
  $("#load").textContent = t("मामला खुल रहा है…", "Opening the case…", "કેસ ખૂલી રહ્યો છે…");
  $("#retry").textContent = t("फिर कोशिश करें", "Try again", "ફરી પ્રયાસ કરો");
  $(".lineup").setAttribute("aria-label", t("तीनों का बयान", "Suspects’ statements", "ત્રણેનાં નિવેદન"));
  $("#shared").textContent = t("तीनों का बयान", "Shared statement", "ત્રણેનું એક જ નિવેદન");
  $("#listen-all span").textContent = t("सभी सुनें", "Play all", "બધા સાંભળો");
  $(".close").setAttribute("aria-label", t("बंद करें", "Close", "બંધ કરો"));
  $("#nav-play").textContent = t("खेलें", "Play", "રમો");
  if ($("#nav-duel")) $("#nav-duel").textContent = t("द्वंद्व", "Duel", "દ્વંદ્વ");
  $("#nav-ranks").textContent = t("रैंक", "Ranks", "રેન્ક");
  if ($("#nav-wars")) $("#nav-wars").textContent = t("जंग", "Wars", "જંગ");
  $("#nav-report").textContent = t("रिपोर्ट", "Report", "અહેવાલ");
  $("#nav-lab").textContent = t("लैब", "Lab", "લૅબ");
  $("#chip-words").textContent = t("सामान्य वाक्य", "Neutral text", "તટસ્થ લખાણ");
  $("#chip-blind").textContent = t("3 आवाज़ें", "3 voices", "૩ અવાજ");
  if ($("#chip-langs")) $("#chip-langs").textContent = t("10 भाषाएँ →", "10 languages →", "૧૦ ભાષાઓ →");
  $("#chip-lab").textContent = t("लैब →", "Lab →", "લૅબ →");
  $("#report").textContent = t("सुनने की रिपोर्ट", "Perception report", "શ્રવણ અહેવાલ");
  $("#consent").textContent = t("आवाज़ें एआई द्वारा बनाई गई हैं। शोध के लिए आपके जवाब, देश का नाम और बुनियादी उपयोग डेटा सुरक्षित रखा जाता है।",
    "AI voices. We save guesses, country codes when available, and traffic signals for research.",
    "આવાજો એઆઈના છે. સંશોધન માટે જવાબો, ઉપલબ્ધ દેશ કોડ અને ટ્રાફિક સંકેતો સાચવીએ છીએ.");
}

export function switchLanguage(value, inventory, currentBase) {
  const lang = value === "gu" ? "gu-IN" : "hi-IN";
  const available = inventory.filter(item => item.lang === lang);
  const target = available.find(item => item.base === currentBase) || available[0];
  if (!target) return false;
  try { localStorage.setItem("sw-ui", value); } catch { /* ignore */ }
  sessionStorage.setItem("current-case", target.id);
  sessionStorage.removeItem("foreign-ear");
  location.replace(value === "hi" ? "/" : "/?ui=" + value);
  return true;
}
