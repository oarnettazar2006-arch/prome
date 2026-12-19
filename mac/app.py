"""Prome on the Mac: one small local web service in front of the models.

Start: see mac/README.md. It listens on 127.0.0.1 only, and every request must carry the shared secret.
Calls are never written to disk nor to the logs.
"""

import asyncio
import hmac
import logging
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from datetime import date

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from dossiers import router as job_files
from engine import MAX_TEXT, AudioTooLong, Engine, NoVoice, UnreadableAudio
from report import read_report

Engine.report = read_report  # dictated reports: see report.py

HOST = "127.0.0.1"
PORT = int(os.environ.get("PROME_MAC_PORT", "8420"))
SECRET_HEADER = "x-prome-secret"
MIN_SECRET = 32
MAX_AUDIO_BYTES = 4 * 1024 * 1024
MAX_JSON_BYTES = 32 * 1024
MAX_WAITING = 4

log = logging.getLogger("prome")


class Refusal(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        self.status, self.code, self.message = status, code, message

    def response(self) -> JSONResponse:
        return JSONResponse({"error": {"code": self.code, "message": self.message}}, self.status)


# One worker thread owns the models: MLX arrays are bound to the thread that made them.
worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="models")
waiting = 0
engine: Engine | None = None


async def on_models(method: str, *args):
    """Runs one engine method on the models' thread. Refuses new work when the line is too long."""
    global waiting
    if engine is None or waiting >= MAX_WAITING:
        raise Refusal(503, "occupe", "Le Mac est occupé.")
    waiting += 1
    try:
        return await asyncio.get_running_loop().run_in_executor(worker, getattr(engine, method), *args)
    finally:
        waiting -= 1


@asynccontextmanager
async def lifespan(_: FastAPI):
    global engine
    loop = asyncio.get_running_loop()
    loaded = await loop.run_in_executor(worker, Engine)
    await loop.run_in_executor(worker, loaded.load)
    engine = loaded
    log.warning("Prome is ready on http://%s:%s", HOST, PORT)
    yield
    engine = None
    await loop.run_in_executor(worker, loaded.unload)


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
async def health():
    return {"ok": engine is not None, "index": engine is not None and engine.collection is not None}


@app.post("/transcription")
async def transcription(request: Request):
    audio = await read_body(request, MAX_AUDIO_BYTES)
    try:
        return await on_models("transcribe", audio)
    except AudioTooLong:
        raise Refusal(413, "audio_trop_long", "L'audio dépasse 2 minutes.") from None
    except UnreadableAudio:
        raise Refusal(415, "audio_illisible", "Ce format audio n'est pas lisible.") from None
    except NoVoice:
        raise Refusal(422, "voix_absente", "Aucune voix dans cet audio.") from None


@app.post("/fiche")
async def form(body: TextIn):
    return await on_models("form", body.texte)


@app.post("/compte-rendu")
async def report(body: TextIn):
    return await on_models("report", body.texte)


@app.post("/cas-semblables")
async def similar_cases(body: SimilarIn):
    if engine is not None and engine.collection is None:
        raise Refusal(503, "index_absent", "L'index des cas n'est pas construit.")
    cases = await on_models("similar", body.symptome, body.avant.isoformat(), body.type, body.marque, body.limite)
    return {"cas": cases}


if __name__ == "__main__":
    if len(os.environ.get("PROME_MAC_SECRET", "")) < MIN_SECRET:
        sys.exit(f"PROME_MAC_SECRET is missing or shorter than {MIN_SECRET} characters. See mac/README.md.")
    uvicorn.run(app, host=HOST, port=PORT, log_level="warning", server_header=False)
