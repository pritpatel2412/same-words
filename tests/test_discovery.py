import json
import re
from xml.etree import ElementTree

from api.discovery import COPY, URLS, game_page, page, sitemap


def test_game_head_and_faq_agree_in_every_interface() -> None:
    for lang, url in URLS.items():
        html = page(lang)
        assert f'<html lang="{lang}">' in html
        assert f'<link rel="canonical" href="{url}">' in html
        assert html.count('rel="alternate"') == 4
        assert 'name="twitter:card"' in html
        graph = json.loads(re.search(r'application/ld\+json">(.+?)</script>', html)[1])["@graph"]
        assert graph[0]["url"] == url
        assert len(graph[1]["mainEntity"]) == len(COPY[lang][3])
        assert "culprit" not in html and 'id="language" type="button" aria-haspopup="dialog" hidden' not in html


def test_challenge_query_is_never_in_canonical_or_markup() -> None:
    assert "noindex" in game_page("gu", "c11").headers["X-Robots-Tag"]
    assert "c11" not in game_page("hi", "c11").body.decode()
    assert len(ElementTree.fromstring(sitemap().body)) == 4


def test_ssr_ui_matches_requested_locale_without_hindi_leak() -> None:
    en = page("en")
    for hindi in ("खेलें", "रैंक", "रिपोर्ट", "लैब", "सभी मामले", "सभी सुनें", "फ़ैसला दर्ज करें", "सुनने की रिपोर्ट"):
        assert hindi not in en
    assert ">Play</a>" in en and ">Wars</a>" in en and ">Accuse</span>" in en
    gu = page("gu")
    assert ">રમો</a>" in gu and ">જંગ</a>" in gu and ">નિર્ણય આપો</span>" in gu
