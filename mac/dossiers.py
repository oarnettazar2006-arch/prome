"""Shared job files: what the planner accepts on the computer shows up on the technician's phone.

One JSON file on this Mac. It holds ids, codes and the caller's words for the breakdown.
Names and places are not stored: the app reads them again from the dataset.
The stage and the public never see each other's files: nobody can write on the phone shown on stage.
"""

import json
import os
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

FILE = Path(os.environ.get("PROME_DOSSIERS") or Path(__file__).resolve().parent / "dossiers.json")
MAX_KEPT = 200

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
    """Newest first."""
    return json.loads(FILE.read_text(encoding="utf8")) if FILE.exists() else []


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
    same = ("machineId", "date", "scene")
    others = [f for f in read_all() if any(f[k] != kept[k] for k in same)]
    write_all([kept, *others][:MAX_KEPT])
    return kept


@router.get("/dossiers")
async def find(request: Request, machine: str | None = None, technicien: str | None = None, date: date | None = None):
    return {
        "dossiers": [
            f
            for f in read_all()
            if f["scene"] == request.state.on_stage
            and machine in (None, f["machineId"])
            and technicien in (None, f["technicien"])
            and (date is None or date.isoformat() == f["date"])
        ][:50]
    }
