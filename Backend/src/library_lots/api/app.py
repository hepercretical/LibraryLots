"""FastAPI application for local frontend development."""

import threading
import uuid

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from library_lots.analysis.dataset import normalize
from library_lots.steam.importer import ImportErrorState, import_library

app = FastAPI(title="Library Lots API", version="0.1.0")
import_lock = threading.Lock()
snapshot = {}
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    """Return a non-sensitive service readiness response."""

    return {"status": "ok", "service": "library-lots-backend"}


class ImportRequest(BaseModel):
    profile: str = Field(max_length=256)


@app.post("/api/library/import")
def load_library(body: ImportRequest) -> dict:
    if not import_lock.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="rate_limited")
    try:
        result = import_library(body.profile)
        dataset, partial = normalize(result["games"], result["imported_at"], result["partial"])
        result["games"] = dataset.to_dicts()
        token = uuid.uuid4().hex
        snapshot.clear()
        snapshot.update(token=token, games=result["games"])
        result["token"] = token
        result["partial"] = partial
        return result
    except ImportErrorState as exc:
        statuses = {
            "invalid_input": 400,
            "not_found": 404,
            "hidden": 403,
            "rate_limited": 429,
            "configuration": 503,
            "unavailable": 502,
        }
        raise HTTPException(status_code=statuses[exc.code], detail=exc.code) from None
    finally:
        import_lock.release()


class SnapshotRequest(BaseModel):
    token: str = Field(max_length=32)
    name: str = Field(default="", max_length=200)
    status: str = "all"
    genre: str = Field(default="", max_length=200)
    sort: str = "name"


def get_snapshot(token):
    if token != snapshot.get("token"):
        raise HTTPException(status_code=409, detail="stale_profile")
    return snapshot["games"]


@app.post("/api/library/enrich")
def enrich_library(body: SnapshotRequest) -> dict:
    from library_lots.steam.store import enrich

    if not import_lock.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="rate_limited")
    try:
        games = get_snapshot(body.token)
        enriched = enrich(games)
        if body.token != snapshot.get("token"):
            raise HTTPException(status_code=409, detail="stale_profile")
        snapshot["games"] = enriched
        return {"games": enriched}
    finally:
        import_lock.release()


@app.post("/api/library/analyze")
def analyze_library(body: SnapshotRequest) -> dict:
    from library_lots.analysis.results import analyze

    if body.status not in {"all", "played", "unplayed"} or body.sort not in {"name", "hours"}:
        raise HTTPException(status_code=400, detail="invalid_filter")
    from library_lots.charts.figures import figures

    result = analyze(get_snapshot(body.token), body.name, body.status, body.genre, body.sort)
    result["figures"] = figures(result)
    return result
