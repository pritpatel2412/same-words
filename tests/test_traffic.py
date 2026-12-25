import json

from api.statistics import summarise
from api.traffic import Traffic, observed_traffic


def test_country_requires_host_and_keeps_coarse_code_only():
    headers = {
        "user-agent": "Mozilla/5.0 Chrome/148.0",
        "sec-fetch-site": "same-origin",
        "x-vercel-ip-country": "in",
        "x-vercel-ip-city": "Ahmedabad",
        "x-forwarded-for": "192.0.2.20",
    }
    assert observed_traffic(headers, vercel=True) == Traffic("IN", "browser_like")
    assert observed_traffic(headers, vercel=False) == Traffic(None, "browser_like")
    headers["x-vercel-ip-country"] = "not a code"
    assert observed_traffic(headers, vercel=True).country_code is None


def test_automation_and_missing_signals_are_distinct():
    assert observed_traffic({"user-agent": "curl/8.0"}, vercel=True).signal == "automation_hint"
    assert observed_traffic({"user-agent": "Mozilla/5.0 HeadlessChrome/148", "sec-fetch-site": "same-origin"},
                            vercel=True).signal == "automation_hint"
    assert observed_traffic({"x-vercel-ip-country": "IN"}, vercel=True).signal == "unknown"


def test_report_groups_labels_by_session_without_exporting_locations_or_ids():
    row = (True, "hi-IN", "{}", '{"A":"happy"}', '{"A":"happy"}')
    report = summarise([
        ("example1", *row, "browser_like"),
        ("example1", *row, "automation_hint"),
        ("example2", *row),
        ("example3", *row, "browser_like"),
    ])
    assert report["traffic"] == {"browser_like": 1, "automation_hint": 1, "unknown": 1}
    assert report["players"] == 3 and report["guesses"] == 4
    assert "example" not in json.dumps(report)
    assert "country_code" not in json.dumps(report)
