import json
import re
from xml.etree import ElementTree

from api.discovery import COPY, URLS, game_page, llms_txt, page, robots, sitemap


def test_game_head_and_faq_agree_in_every_interface() -> None:
    for lang, url in URLS.items():
        html = page(lang)
        assert f'<html lang="{lang}">' in html
        assert f'<link rel="canonical" href="{url}">' in html
        assert html.count('rel="alternate"') == 4
        assert 'name="twitter:card"' in html
        graph = json.loads(re.search(r'application/ld\+json">(.+?)</script>', html)[1])["@graph"]
        assert graph[0]["url"] == url
        assert graph[1]["@type"] == "HowTo" and len(graph[1]["step"]) == 3
        assert len(graph[2]["mainEntity"]) == len(COPY[lang][3])
        assert "culprit" not in html and 'id="language" type="button" aria-haspopup="dialog" hidden' not in html


def test_challenge_query_is_never_in_canonical_or_markup() -> None:
    assert "noindex" in game_page("gu", "c11").headers["X-Robots-Tag"]
    assert "c11" not in game_page("hi", "c11").body.decode()
    locs = [el.text for el in ElementTree.fromstring(sitemap().body).iter() if el.tag.endswith("loc")]
    assert len(locs) == 8
    assert any(u.endswith("/duel") for u in locs)
    assert any(u.endswith("/ranks") for u in locs)
    assert any(u.endswith("/language-wars") for u in locs)
    assert any(u.endswith("/lab") for u in locs)


def test_geo_llms_txt_and_robots_expose_verified_public_info() -> None:
    text = llms_txt().body.decode()
    assert "same-words-ten.vercel.app/lab" in text
    assert "same-words-antigravity-pack" not in text
    assert "v4-pro" not in text and "SARVAM_API_KEY" not in text
    rob = robots().body.decode()
    assert "PerplexityBot" in rob and "llms.txt" in rob and "Disallow: /killtest" in rob


def test_ssr_ui_matches_requested_locale_without_hindi_leak() -> None:
    en = page("en")
    for hindi in ("खेलें", "रैंक", "रिपोर्ट", "लैब", "सभी मामले", "सभी सुनें", "फ़ैसला दर्ज करें", "सुनने की रिपोर्ट"):
        assert hindi not in en
    assert ">Play</a>" in en and ">Wars</a>" in en and ">Accuse</span>" in en
    gu = page("gu")
    assert ">રમો</a>" in gu and ">જંગ</a>" in gu and ">નિર્ણય આપો</span>" in gu
