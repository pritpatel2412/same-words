"""Coarse traffic signals for trial quality. Request headers themselves are never stored."""

import re
from collections.abc import Mapping
from typing import Literal, NamedTuple

Signal = Literal["browser_like", "automation_hint", "unknown"]
AUTOMATION = re.compile(
    r"\b(?:headlesschrome|playwright|puppeteer|selenium|curl|wget|httpx|python-requests|"
    r"postmanruntime|aiohttp|bot|googlebot|bingbot)\b", re.IGNORECASE,
)
BROWSER = re.compile(r"\b(?:Chrome|Firefox|Safari|Edg|OPR)/", re.IGNORECASE)
SIGNAL_ORDER = {"unknown": 0, "browser_like": 1, "automation_hint": 2}


class Traffic(NamedTuple):
    country_code: str | None
    signal: Signal


UNKNOWN_TRAFFIC = Traffic(None, "unknown")


def observed_traffic(headers: Mapping[str, str], *, vercel: bool) -> Traffic:
    country = headers.get("x-vercel-ip-country", "").upper() if vercel else ""
    country_code = country if re.fullmatch(r"[A-Z]{2}", country) and country not in {"XX", "ZZ"} else None
    agent = headers.get("user-agent", "")[:512]
    if AUTOMATION.search(agent):
        return Traffic(country_code, "automation_hint")
    if BROWSER.search(agent) and headers.get("sec-fetch-site") == "same-origin":
        return Traffic(country_code, "browser_like")
    return Traffic(country_code, "unknown")


def combine_signal(previous: str, observed: object) -> str:
    if isinstance(observed, str) and SIGNAL_ORDER.get(observed, 0) > SIGNAL_ORDER[previous]:
        return observed
    return previous
