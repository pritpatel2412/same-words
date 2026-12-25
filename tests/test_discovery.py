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
