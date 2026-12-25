from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from api.discovery import router as discovery_router
from api.game import router as game_router
from api.killtest import router as killtest_router
from api.score import router as score_router
from api.statistics import router as statistics_router
from pipeline.config import ROOT

app = FastAPI(title="SAME WORDS")
app.include_router(discovery_router)
app.include_router(game_router)
app.include_router(statistics_router)
app.include_router(score_router)
app.include_router(killtest_router)
app.mount("/assets", StaticFiles(directory=ROOT / "web"), name="assets")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
