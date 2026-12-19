"""Shared job files: what the planner accepts on the computer shows up on the technician's phone.

One JSON file on this Mac. It holds ids, codes and the caller's words for the breakdown.
Names and places are not stored: the app reads them again from the dataset.
The stage and the public never see each other's files: nobody can write on the phone shown on stage.
"""

import json
import logging
import os
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

FILE = Path(os.environ.get("PROME_DOSSIERS") or Path(__file__).resolve().parent / "dossiers.json")
# For the stage, and as many for the public: one never pushes the other out.
MAX_KEPT = 200

log = logging.getLogger("prome")

Id = Annotated[str, StringConstraints(pattern=r"^[A-Z0-9-]{1,40}$")]


class JobFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    machineId: Id
    date: date
    creneau: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}-\d{2}:\d{2}$")
    symptome: str | None = Field(default=None, max_length=120)
    gravite: Literal["P1", "P2", "P3"] | None = None
    technicien: Id | None = None
    pieces: list[Id] = Field(default=[], max_length=3)


def read_all() -> list[dict]:
    """Newest first. A damaged file is put aside, and the list starts again: it never blocks the phone."""
    if not FILE.exists():
        return []
    try:
        files = json.loads(FILE.read_text(encoding="utf8"))
        if isinstance(files, list) and all(isinstance(f, dict) and {"machineId", "date", "scene"} <= f.keys() for f in files):
            return files
    except ValueError:
        pass
    aside = FILE.with_name(f"{FILE.stem}-abime-{datetime.now():%H%M%S}.json")
    FILE.replace(aside)
    log.error("Damaged job files, put aside in %s", aside.name)
    return []


def write_all(files: list[dict]) -> None:
    """Written beside, then swapped: a cut in the middle never leaves half a file."""
    beside = FILE.with_suffix(".tmp")
    beside.write_text(json.dumps(files, ensure_ascii=False, indent=1), encoding="utf8")
    beside.replace(FILE)


router = APIRouter()


# No `await` between reading and writing: two requests can never overwrite each other.
@router.post("/dossiers", status_code=201)
async def keep(request: Request, job: JobFile):
    """One file per machine and day. Accepting again replaces it: the phone always shows the last decision."""
    now = datetime.now(UTC).isoformat(timespec="seconds")
    kept = {**job.model_dump(mode="json"), "accepteLe": now, "scene": request.state.on_stage}
    files = read_all()
    mine = [f for f in files if f["scene"] == kept["scene"] and (f["machineId"], f["date"]) != (kept["machineId"], kept["date"])]
    theirs = [f for f in files if f["scene"] != kept["scene"]]
    write_all([kept, *mine][:MAX_KEPT] + theirs)
    return kept


@router.get("/dossiers")
async def find(request: Request):
    """Every file of this caller's side. The site keeps the answer a few seconds and filters it for each phone."""
    return {"dossiers": [f for f in read_all() if f["scene"] == request.state.on_stage]}
