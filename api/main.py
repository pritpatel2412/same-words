from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from api.killtest import router as killtest_router
from pipeline.config import ROOT

app = FastAPI(title="SAME WORDS")
app.include_router(killtest_router)
app.mount("/assets", StaticFiles(directory=ROOT / "web"), name="assets")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
