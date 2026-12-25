from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from pipeline.config import ROOT
from pipeline.render import CACHE
from pipeline.trial import TrialStore

router = APIRouter(prefix="/killtest", include_in_schema=False)
PRIVATE_HEADERS = {"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"}


class Label(BaseModel):
    clip_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    label: str = Field(max_length=20)


def listener_session(x_listener_token: Annotated[str, Header()] = "") -> tuple[TrialStore, str]:
    if not x_listener_token:
        raise HTTPException(401, "Open your assigned listener link.")
    try:
        store = TrialStore()
    except FileNotFoundError:
        raise HTTPException(503, "The listening test has not been prepared yet.") from None
    if x_listener_token not in store.trial.listeners:
        raise HTTPException(401, "Open your assigned listener link.")
    return store, x_listener_token


Session = Annotated[tuple[TrialStore, str], Depends(listener_session)]


def progress(store: TrialStore, listener: str) -> dict[str, object]:
    order = store.trial.listeners[listener]
    answered = len(store.listener_labels(listener))
    return {
        "answered": answered,
        "total": len(order),
        "clip_id": order[answered] if answered < len(order) else None,
        "options": store.trial.deliveries,
    }


@router.get("")
def page() -> FileResponse:
    return FileResponse(ROOT / "web" / "killtest.html", headers=PRIVATE_HEADERS)


@router.get("/session")
def session(listener: Session) -> dict[str, object]:
    return progress(*listener)


@router.get("/audio/{clip_id}")
def audio(clip_id: str, listener: Session) -> FileResponse:
    store, token = listener
    if clip_id != progress(store, token)["clip_id"]:
        raise HTTPException(404, "This clip is unavailable.")
    path = CACHE / store.trial.clips[clip_id].wav
    if not path.is_file():
        raise HTTPException(503, "The clip is missing. Ask the organizer to prepare the trial again.")
    return FileResponse(path, media_type="audio/wav", filename="clip.wav", headers=PRIVATE_HEADERS)


@router.post("/label")
def label(body: Label, listener: Session) -> dict[str, object]:
    store, token = listener
    try:
        store.record(token, body.clip_id, body.label)
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from None
    store.save_report()
    return progress(store, token)
