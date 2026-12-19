"""Prome on the Mac: one small local web service in front of the models.

Start: see mac/README.md. It listens on 127.0.0.1 only, and every request must carry the shared secret.
Calls are never written to disk nor to the logs.
"""

import asyncio
import hmac
import logging
import os
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from dossiers import router as job_files
from engine import (
    EMBED_MODEL,
    FORM_MODEL,
    MAX_SECONDS,
    MAX_TEXT,
    AudioTooLong,
    Engine,
    NoVoice,
    UnreadableAudio,
    models_in_memory,
    wake_models,
)
from report import read_report

Engine.report = read_report  # dictated reports: see report.py

HOST = "127.0.0.1"
PORT = int(os.environ.get("PROME_MAC_PORT", "8420"))
SECRET_HEADER = "x-prome-secret"
MIN_SECRET = 32
MAX_AUDIO_BYTES = 4 * 1024 * 1024
MAX_JSON_BYTES = 32 * 1024
# The stage computer: our own site adds this header, after it has checked the key of the stage.
STAGE_HEADER = "x-prome-scene"
# Requests in line at most. The public and the stage each have their own line.
MAX_WAITING = 3
# After each request of the stage, the models work for it alone this long: time to speak between two clicks.
STAGE_SECONDS = 600
# Seconds of voice and passes of Whisper. Two noisy minutes hold the models 15 s: never for an unknown visitor.
VOICE = {"stage": (MAX_SECONDS, 2), "public": (45, 1)}
# Nobody waits longer than this on the other side: older work is dropped, and a job this long is a stuck model.
MAX_AGE = 12

log = logging.getLogger("prome")


class Refusal(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        self.status, self.code, self.message = status, code, message

    def response(self) -> JSONResponse:
        return JSONResponse({"error": {"code": self.code, "message": self.message}}, self.status)


# One worker thread owns the models: MLX arrays are bound to the thread that made them.
worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="models")
engine: Engine | None = None


class Line:
    """Who waits for the models, and since when."""

    def __init__(self) -> None:
        self.waiting = {"stage": 0, "public": 0}
        self.stage_until = 0.0
        self.job_since: float | None = None

    def is_kept_for_stage(self) -> bool:
        return time.monotonic() < self.stage_until

    def is_stuck(self) -> bool:
        since = self.job_since
        return since is not None and time.monotonic() - since > MAX_AGE


line = Line()
BUSY = (503, "occupe", "Le Mac est occupé.")


def who(request: Request) -> str:
    return "stage" if request.headers.get(STAGE_HEADER) == "1" else "public"


async def on_models(request: Request, method: str, *args):
    """Runs one engine method on the models' thread. Refuses new work when the line is too long."""
    caller, asked = who(request), time.monotonic()
    if engine is None or line.waiting[caller] >= MAX_WAITING or (caller == "public" and line.is_kept_for_stage()):
        raise Refusal(*BUSY)

    def work():
        # Asked again when its turn comes: the stage may have started, or the caller may be gone.
        if time.monotonic() - asked > MAX_AGE or (caller == "public" and line.is_kept_for_stage()):
            raise Refusal(*BUSY)
        line.job_since = time.monotonic()
        try:
            return getattr(engine, method)(*args)
        finally:
            line.job_since = None

    line.waiting[caller] += 1
    try:
        return await asyncio.get_running_loop().run_in_executor(worker, work)
    finally:
        line.waiting[caller] -= 1


def forget_old_sounds() -> None:
    """A service killed in the middle of a call leaves its sound on the disk."""
    for sound in Path(tempfile.gettempdir()).glob("prome-*.audio"):
        try:
            if time.time() - sound.stat().st_mtime > 60:
                sound.unlink()
        except OSError:
            pass


waking = threading.Lock()


def call_models_back() -> None:
    """Another program, or a lack of memory, may push our models out of Ollama. They come back on their own, once at a time."""

    def wake():
        try:
            wake_models()
        except (OSError, ValueError, KeyError) as error:
            log.warning("The models did not come back: %s", type(error).__name__)
        finally:
            waking.release()

    if waking.acquire(blocking=False):
        threading.Thread(target=wake, daemon=True).start()


@asynccontextmanager
async def lifespan(_: FastAPI):
    global engine
    forget_old_sounds()
    loop = asyncio.get_running_loop()
    loaded = await loop.run_in_executor(worker, Engine)
    await loop.run_in_executor(worker, loaded.load)
    engine = loaded
    log.warning("Prome is ready on http://%s:%s", HOST, PORT)
    yield
    # The models stay in Ollama: another service of this Mac may be using them.
    engine = None


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(job_files)


@app.middleware("http")
async def check_secret(request: Request, call_next):
    expected = os.environ.get("PROME_MAC_SECRET", "")
    given = request.headers.get(SECRET_HEADER, "")
    if len(expected) < MIN_SECRET or not hmac.compare_digest(given.encode(), expected.encode()):
        return Refusal(401, "non_autorise", "Accès refusé.").response()
    # Only the audio route reads its own body: every other body must announce a small size.
    size = request.headers.get("content-length", "0")
    if request.url.path != "/transcription" and (
        "transfer-encoding" in request.headers or not size.isdigit() or int(size) > MAX_JSON_BYTES
    ):
        return Refusal(413, "entree_trop_longue", "Demande trop longue.").response()
    request.state.on_stage = who(request) == "stage"
    if request.state.on_stage:
        line.stage_until = time.monotonic() + STAGE_SECONDS
    return await call_next(request)


@app.exception_handler(Refusal)
async def refused(_: Request, error: Refusal):
    return error.response()


@app.exception_handler(RequestValidationError)
async def invalid(_: Request, __: RequestValidationError):
    return Refusal(400, "requete_invalide", "Demande invalide.").response()


@app.exception_handler(Exception)
async def failed(_: Request, error: Exception):
    log.error("Unexpected error: %s", type(error).__name__)
    return Refusal(500, "erreur_interne", "Le Mac n'a pas pu répondre.").response()


async def read_body(request: Request, limit: int) -> bytes:
    """Reads the body and stops as soon as it passes the limit, whatever Content-Length says."""
    body = bytearray()
    async for chunk in request.stream():
        body += chunk
        if len(body) > limit:
            raise Refusal(413, "audio_trop_long", "L'audio dépasse 4 Mo.")
    return bytes(body)


# ---------- routes ----------


class TextIn(BaseModel):
    texte: str = Field(min_length=1, max_length=MAX_TEXT)


class SimilarIn(BaseModel):
    symptome: str = Field(min_length=2, max_length=200)
    avant: date
    type: str | None = Field(default=None, max_length=60)
    marque: str | None = Field(default=None, max_length=60)
    limite: int = Field(default=10, ge=1, le=40)


@app.get("/sante")
async def health(request: Request):
    """`ok`: the models would work now for this caller. `occupe`: they work, but they are kept for the stage."""
    held = await asyncio.to_thread(models_in_memory)
    if engine is not None and held is not None and not {FORM_MODEL, EMBED_MODEL} <= held:
        call_models_back()
    works = engine is not None and not line.is_stuck() and held is not None and FORM_MODEL in held
    busy = works and who(request) == "public" and line.is_kept_for_stage()
    return {"ok": works and not busy, "occupe": busy, "index": engine is not None and engine.collection is not None}


@app.post("/transcription")
async def transcription(request: Request):
    audio = await read_body(request, MAX_AUDIO_BYTES)
    try:
        return await on_models(request, "transcribe", audio, *VOICE[who(request)])
    except AudioTooLong:
        raise Refusal(413, "audio_trop_long", "L'audio est trop long.") from None
    except UnreadableAudio:
        raise Refusal(415, "audio_illisible", "Ce format audio n'est pas lisible.") from None
    except NoVoice:
        raise Refusal(422, "voix_absente", "Aucune voix dans cet audio.") from None


@app.post("/fiche")
async def form(request: Request, body: TextIn):
    return await on_models(request, "form", body.texte)


@app.post("/compte-rendu")
async def report(request: Request, body: TextIn):
    return await on_models(request, "report", body.texte)


@app.post("/cas-semblables")
async def similar_cases(request: Request, body: SimilarIn):
    if engine is not None and engine.collection is None:
        raise Refusal(503, "index_absent", "L'index des cas n'est pas construit.")
    cases = await on_models(request, "similar", body.symptome, body.avant.isoformat(), body.type, body.marque, body.limite)
    return {"cas": cases}


if __name__ == "__main__":
    if len(os.environ.get("PROME_MAC_SECRET", "")) < MIN_SECRET:
        sys.exit(f"PROME_MAC_SECRET is missing or shorter than {MIN_SECRET} characters. See mac/README.md.")
    uvicorn.run(app, host=HOST, port=PORT, log_level="warning", server_header=False)
