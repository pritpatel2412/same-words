from fastapi import FastAPI, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles

from api.cues import router as cues_router
from api.dictate import router as dictate_router
from api.discovery import router as discovery_router
from api.doc_ai import router as doc_ai_router
from api.duel import router as duel_router
from api.game import router as game_router
from api.killtest import router as killtest_router
from api.lab import router as lab_router
from api.leaderboard import router as leaderboard_router
from api.score import router as score_router
from api.statistics import router as statistics_router
from pipeline.config import ROOT

BINARY_SUFFIXES = (".webp", ".woff2", ".jpg", ".jpeg", ".png", ".wav", ".mp3", ".ogg")


class TextOnlyGZip:
    """Skip gzip on already-compressed media (WebP/WOFF2/JPG/WAV) to avoid CPU stalls."""

    def __init__(self, asgi_app, minimum_size: int = 500) -> None:
        self.raw = asgi_app
        self.gzip = GZipMiddleware(asgi_app, minimum_size=minimum_size)

    async def __call__(self, scope, receive, send) -> None:
        path = scope.get("path", "").lower()
        target = self.raw if path.endswith(BINARY_SUFFIXES) else self.gzip
        await target(scope, receive, send)


app = FastAPI(title="SAME WORDS")
app.add_middleware(TextOnlyGZip, minimum_size=500)


@app.middleware("http")
async def asset_cache_headers(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    if path.startswith("/assets/"):
        if path.endswith((".woff2", ".webp", ".jpg", ".png", ".svg")):
            response.headers["Cache-Control"] = "public, max-age=604800, immutable"
        elif request.query_params.get("v"):
            response.headers["Cache-Control"] = "public, max-age=86400"
        else:
            response.headers["Cache-Control"] = "public, max-age=300"
    elif path == "/api/lab":
        response.headers["Cache-Control"] = "public, max-age=60, s-maxage=600, stale-while-revalidate=3600"
        response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=600, stale-while-revalidate=3600"
    elif path == "/api/reader" or (path == "/api/report" and "cohort" in request.query_params):
        # A judge following the Reader link should not see two separately cached samples.
        response.headers["Cache-Control"] = "no-store"
    elif path in ("/api/report", "/api/language-wars", "/api/cues/stats"):
        response.headers["Cache-Control"] = "public, max-age=15, s-maxage=60, stale-while-revalidate=300"
        response.headers["Vercel-CDN-Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300"
    elif path in ("/llms.txt", "/robots.txt", "/sitemap.xml"):
        response.headers["Cache-Control"] = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
    return response


app.include_router(discovery_router)
app.include_router(game_router)
app.include_router(statistics_router)
app.include_router(score_router)
app.include_router(leaderboard_router)
app.include_router(cues_router)
app.include_router(dictate_router)
app.include_router(doc_ai_router)
app.include_router(duel_router)
app.include_router(lab_router)
app.include_router(killtest_router)
app.mount("/assets", StaticFiles(directory=ROOT / "web"), name="assets")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
