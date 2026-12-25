"""Localized, crawlable game descriptions and public sharing metadata."""

import json
from functools import lru_cache
from html import escape

from fastapi import APIRouter
from fastapi.responses import HTMLResponse, PlainTextResponse, Response

from pipeline.config import ROOT

router = APIRouter()
SITE = "https://same-words-ten.vercel.app"
URLS = {"hi": SITE + "/", "gu": SITE + "/?ui=gu", "en": SITE + "/?ui=en"}
IMAGE = SITE + "/assets/social.jpg"
COPY = {
    "hi": (
        "Same Words · आवाज़ सुनकर रहस्य सुलझाएँ",
        "तीन संदिग्ध एक ही वाक्य बोलते हैं। आवाज़ से भावना पहचानें, सुराग मिलाएँ और अपने दोस्तों को चुनौती दें।",
        "खेल के बारे में",
        [
            ("कैसे खेलें?", "गवाह का सुराग पढ़ें। तीनों की आवाज़ सुनें और हर आवाज़ का भाव चुनें। फिर तस्वीर चुनकर अपना फ़ैसला दर्ज करें।"),
            ("किन भाषाओं में खेल सकते हैं?", "आठों मामले हिन्दी और गुजराती में हैं। पार्क की बेंच का बयान दस भारतीय भाषाओं में सुन सकते हैं। अंग्रेज़ी में भी निर्देश पढ़ सकते हैं।"),
            ("स्कोर कैसे साझा करें?", "फ़ैसले के बाद स्कोर खोलें। कार्ड सहेजें या दोस्त को उन्हीं मामलों का लिंक भेजें। लिंक में आपके जवाब नहीं होते।"),
            ("आवाज़ें किसकी हैं?", "आवाज़ें सरवम की तकनीक से बनाई गई हैं। यह खेल भाव पहचानने के बारे में है। असल ज़िंदगी में आवाज़ से किसी का दोष तय नहीं होता।"),
        ],
    ),
    "gu": (
        "Same Words · અવાજ સાંભળીને રહસ્ય ઉકેલો",
        "ત્રણ શંકાસ્પદ વ્યક્તિઓ એક જ વાક્ય બોલે છે. અવાજ પરથી ભાવ ઓળખો, સંકેત સાથે મેળવો અને મિત્રોને પડકારો.",
        "રમત વિશે",
        [
            ("કેવી રીતે રમવું?", "સાક્ષીનો સંકેત વાંચો. ત્રણેય અવાજ સાંભળીને દરેકનો ભાવ પસંદ કરો. પછી ફોટો પસંદ કરીને નિર્ણય આપો."),
            ("કઈ ભાષાઓ ઉપલબ્ધ છે?", "આઠેય કેસ ગુજરાતી અને હિન્દીમાં છે. બગીચાની બેન્ચનું નિવેદન દસ ભારતીય ભાષાઓમાં સાંભળી શકાય છે. અંગ્રેજીમાં પણ સૂચનાઓ વાંચી શકો છો."),
            ("સ્કોર કેવી રીતે શેર કરવો?", "નિર્ણય પછી સ્કોર ખોલો. કાર્ડ સાચવો અથવા મિત્રને એ જ કેસની લિંક મોકલો. લિંકમાં તમારા જવાબો નથી."),
            ("આવાજ કોના છે?", "આવાજો સરવમની ટેક્નોલૉજીથી બનાવ્યા છે. રમતમાં ભાવ ઓળખવાનો છે. વાસ્તવિક જીવનમાં અવાજ પરથી કોઈનો દોષ નક્કી થતો નથી."),
        ],
    ),
    "en": (
        "Same Words · A voice detective game in 10 Indian languages",
        "Three suspects say one sentence. Match the emotion to a witness clue, solve a mystery by ear and challenge a friend to the same rounds.",
        "About the game",
        [
            ("How do I play Same Words?", "Listen to all three suspects and tag each voice with the emotion you hear. Pick the portrait that matches the witness clue, then accuse to reveal the answer."),
            ("Which languages can I play?", "All eight mysteries have Hindi and Gujarati audio. The park bench case also supports Bengali, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Read clues in English, Hindi or Gujarati."),
            ("How do I challenge a friend?", "Open your score after a verdict. Save the card or send the link to play the same rounds. The link leaves out your answers and session ID."),
            ("Who recorded the voices?", "The voices are generated with Sarvam’s latest TTS model. The game tests how people hear performed emotions. A voice cannot establish guilt in real life."),
        ],
    ),
}


# SSR UI replacements so /?ui=en and /?ui=gu never flash Hindi text before JS hydrates.
UI_REPLACEMENTS = {
    "en": (
        (">खेलें</a>", ">Play</a>"),
        (">द्वंद्व</a>", ">Duel</a>"),
        (">रैंक</a>", ">Ranks</a>"),
        (">जंग</a>", ">Wars</a>"),
        (">रिपोर्ट</a>", ">Report</a>"),
        (">लैब</a>", ">Lab</a>"),
        ('aria-label="खेल"', 'aria-label="Game"'),
        ('aria-label="तीनों संदिग्धों का बयान"', 'aria-label="Suspects’ statements"'),
        ('aria-label="खेल की भाषा"', 'aria-label="Interface language"'),
        ('aria-label="कैसे खेलें"', 'aria-label="How to play"'),
        (">कैसे खेलें</span>", ">How to play</span>"),
        (">सभी मामले</span>", ">Cases</span>"),
        (">मामला खुल रहा है…</div>", ">Opening the case…</div>"),
        (">फिर कोशिश करें</button>", ">Try again</button>"),
        (">स्कोर</button>", ">Score</button>"),
        (">तीनों का बयान</p>", ">Shared statement</p>"),
        (">सभी सुनें</span>", ">Play all</span>"),
        (">फ़ैसला दर्ज करें</span>", ">Accuse</span>"),
        (">आवाज़ें एआई द्वारा बनाई गई हैं। शोध के लिए आपके जवाब, देश का नाम और बुनियादी उपयोग डेटा सुरक्षित रखा जाता है।</p>", ">AI voices · anonymous guesses</p>"),
        (">सुनने की रिपोर्ट</a>", ">Perception report</a>"),
        ('aria-label="बंद करें"', 'aria-label="Close"'),
        ('<option value="en" lang="en">English</option>', '<option value="en" lang="en" selected>English</option>'),
    ),
    "gu": (
        (">खेलें</a>", ">રમો</a>"),
        (">द्वंद्व</a>", ">દ્વંદ્વ</a>"),
        (">रैंक</a>", ">રેન્ક</a>"),
        (">जंग</a>", ">જંગ</a>"),
        (">रिपोर्ट</a>", ">અહેવાલ</a>"),
        (">लैब</a>", ">લૅબ</a>"),
        ('aria-label="खेल"', 'aria-label="રમત"'),
        ('aria-label="तीनों संदिग्धों का बयान"', 'aria-label="ત્રણેનાં નિવેદન"'),
        ('aria-label="खेल की भाषा"', 'aria-label="રમતની ભાષા"'),
        ('aria-label="कैसे खेलें"', 'aria-label="કેવી રીતે રમવું"'),
        (">कैसे खेलें</span>", ">કેવી રીતે રમવું</span>"),
        (">सभी मामले</span>", ">કેસ</span>"),
        (">मामला खुल रहा है…</div>", ">કેસ ખૂલી રહ્યો છે…</div>"),
        (">फिर कोशिश करें</button>", ">ફરી પ્રયાસ કરો</button>"),
        (">स्कोर</button>", ">સ્કોર</button>"),
        (">तीनों का बयान</p>", ">ત્રણેનું એક જ નિવેદન</p>"),
        (">सभी सुनें</span>", ">બધા સાંભળો</span>"),
        (">फ़ैसला दर्ज करें</span>", ">નિર્ણય આપો</span>"),
        (">आवाज़ें एआई द्वारा बनाई गई हैं। शोध के लिए आपके जवाब, देश का नाम और बुनियादी उपयोग डेटा सुरक्षित रखा जाता है।</p>", ">એઆઈ અવાજો · અનામી જવાબો</p>"),
        (">सुनने की रिपोर्ट</a>", ">શ્રવણ અહેવાલ</a>"),
        ('aria-label="बंद करें"', 'aria-label="બંધ કરો"'),
        ('<option value="gu" lang="gu">ગુજરાતી</option>', '<option value="gu" lang="gu" selected>ગુજરાતી</option>'),
    ),
}


HOWTO = {
    "hi": ("आवाज़ सुनकर मामला कैसे हल करें", ["तीनों संदिग्धों की आवाज़ सुनें।", "हर आवाज़ में सुनाई देने वाला भाव चुनें।", "सुराग से मेल खाने वाली तस्वीर चुनकर फ़ैसला दर्ज करें।"]),
    "gu": ("અવાજ સાંભળીને કેસ કેવી રીતે ઉકેલવો", ["ત્રણેય શંકાસ્પદ અવાજો સાંભળો.", "દરેક અવાજમાં સંભળાતો ભાવ પસંદ કરો.", "સંકેત સાથે મેળ ખાતો ફોટો પસંદ કરીને નિર્ણય આપો."]),
    "en": ("How to solve a Same Words case by ear", ["Listen to all three suspect voices speaking identical words.", "Tag each voice with the emotion you hear.", "Select the portrait matching the witness clue and accuse to reveal the answer."]),
}


@lru_cache(maxsize=3)
def page(lang: str) -> str:
    title, description, label, questions = COPY[lang]
    howto_name, howto_steps = HOWTO[lang]
    canonical = URLS[lang]
    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "VideoGame", "@id": canonical + "#game", "name": "Same Words", "url": canonical,
             "description": description, "image": IMAGE, "gamePlatform": "Web browser",
             "inLanguage": lang, "genre": "Mystery", "isAccessibleForFree": True,
             "creator": {"@type": "Organization", "name": "XForce", "url": SITE}},
            {"@type": "HowTo", "name": howto_name, "inLanguage": lang,
             "step": [{"@type": "HowToStep", "position": i + 1, "text": step} for i, step in enumerate(howto_steps)]},
            {"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in questions
            ]},
        ],
    }
    meta = [
        f"<title>{escape(title)}</title>",
        f'<link rel="canonical" href="{canonical}">',
        f'<link rel="alternate" hreflang="x-default" href="{URLS["hi"]}">',
        *(f'<link rel="alternate" hreflang="{key}" href="{url}">' for key, url in URLS.items()),
        f'<meta name="description" content="{escape(description)}">',
        '<meta name="robots" content="index,follow,max-image-preview:large">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>',
    ]
    for key, value in {"title": title, "description": description, "image": IMAGE,
                       "image:alt": "Same Words · Three suspects behind violet glass",
                       "url": canonical, "site_name": "Same Words", "type": "website"}.items():
        meta.append(f'<meta property="og:{key}" content="{escape(value)}">')
    guide = "".join(f"<h3>{escape(q)}</h3><p>{escape(a)}</p>" for q, a in questions)
    guide = f'<details class="guide wrap"><summary>{label}</summary>{guide}</details>'
    html = (ROOT / "web" / "game.html").read_text(encoding="utf-8")
    html = (html.replace('<html lang="hi">', f'<html lang="{lang}">')
            .replace("<title>Same Words · वही शब्द</title>", "\n  ".join(meta))
            .replace("</footer>", "</footer>" + guide))
    for old, new in UI_REPLACEMENTS.get(lang, ()):
        html = html.replace(old, new)
    return html


@router.get("/", include_in_schema=False)
def game_page(ui: str = "hi", play: str | None = None) -> HTMLResponse:
    headers = {
        "Cache-Control": "private, max-age=0" if play else "public, max-age=30, s-maxage=60, stale-while-revalidate=600",
    }
    if play:
        headers["X-Robots-Tag"] = "noindex, follow"
    return HTMLResponse(page(ui if ui in COPY else "hi"), headers=headers)


@router.get("/robots.txt", include_in_schema=False)
def robots() -> PlainTextResponse:
    bots = "\n".join(f"User-agent: {b}\nAllow: /" for b in ("GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"))
    return PlainTextResponse(
        f"User-agent: *\nAllow: /\nDisallow: /killtest\nDisallow: /api/guess\nDisallow: /api/handle/reroll\n"
        f"{bots}\nSitemap: {SITE}/sitemap.xml\n# LLM guide: {SITE}/llms.txt\n"
    )


@router.get("/llms.txt", include_in_schema=False)
def llms_txt() -> PlainTextResponse:
    return PlainTextResponse((ROOT / "web" / "llms.txt").read_text(encoding="utf-8"))


@router.get("/sitemap.xml", include_in_schema=False)
def sitemap() -> Response:
    pages = [*URLS.values(), SITE + "/duel", SITE + "/ranks", SITE + "/language-wars", SITE + "/report", SITE + "/lab"]
    entries = "".join(f"<url><loc>{escape(url)}</loc></url>" for url in pages)
    return Response(f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{entries}</urlset>',
                    media_type="application/xml")
