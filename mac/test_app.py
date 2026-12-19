"""Doors and limits of the local service, without loading any model.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import io
import json
import os
import tempfile
import threading
import time
import unittest
import wave
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

SECRET = "t" * 40
os.environ["PROME_MAC_SECRET"] = SECRET

import app as service  # noqa: E402
import engine as models  # noqa: E402
from engine import Engine, decode  # noqa: E402


class FakeEngine:
    """Real decoding, no model."""

    collection = None

    def transcribe(self, data: bytes, max_seconds: int = 120, passes: int = 2) -> dict:
        self.passes = passes
        return {"transcription": "bonjour", "secondes": len(decode(data, max_seconds)) / 16000}

    def form(self, text: str) -> dict:
        return {"client": None, "type": None, "marque": None, "symptome": text}


def recording(seconds: float, level: int = 8000) -> bytes:
    samples = (np.sin(np.arange(int(seconds * 16000)) / 20) * level).astype(np.int16)
    file = io.BytesIO()
    with wave.open(file, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes(samples.tobytes())
    return file.getvalue()


class FakeOllama:
    """Holds the names of the models in memory, as the real one does."""

    def __init__(self) -> None:
        held = self.held = {"ministral-3:3b", "bge-m3:latest"}

        class Answers(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def send(self, body: dict) -> None:
                data = json.dumps(body).encode()
                self.send_response(200)
                self.send_header("content-length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):
                self.send({"models": [{"name": name} for name in held]})

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["content-length"])))
                name = {"bge-m3": "bge-m3:latest"}.get(body["model"], body["model"])
                (held.discard if body.get("keep_alive") == 0 else held.add)(name)
                self.send({"embeddings": [[0.0]], "message": {"content": "{}"}})

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Answers)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}"


class ServiceTest(unittest.TestCase):
    def setUp(self) -> None:
        service.engine = FakeEngine()
        service.line = service.Line()
        self.ollama = FakeOllama()
        self.addCleanup(self.ollama.server.shutdown)
        models.OLLAMA = self.ollama.url
        self.web = TestClient(service.app, headers={"x-prome-secret": SECRET})
        self.stage = TestClient(service.app, headers={"x-prome-secret": SECRET, "x-prome-scene": "1"})

    def code(self, response) -> tuple[int, str]:
        return response.status_code, response.json()["error"]["code"]

    def test_every_route_needs_the_secret(self):
        for headers in ({}, {"x-prome-secret": "wrong"}, {"x-prome-secret": SECRET + "t"}):
            stranger = TestClient(service.app, headers=headers)
            for method, path in (("GET", "/sante"), ("POST", "/transcription"), ("POST", "/fiche"), ("GET", "/nope")):
                self.assertEqual(self.code(stranger.request(method, path)), (401, "non_autorise"), path)
        self.assertEqual(self.web.get("/sante").json(), {"ok": True, "occupe": False, "index": False})

    def test_a_missing_secret_on_the_mac_closes_every_door(self):
        os.environ["PROME_MAC_SECRET"] = ""
        try:
            self.assertEqual(TestClient(service.app, headers={"x-prome-secret": ""}).get("/sante").status_code, 401)
        finally:
            os.environ["PROME_MAC_SECRET"] = SECRET

    def test_audio_limits(self):
        send = lambda data: self.web.post("/transcription", content=data)  # noqa: E731
        self.assertEqual(send(recording(3)).json(), {"transcription": "bonjour", "secondes": 3.0})
        self.assertEqual(self.code(send(recording(50))), (413, "audio_trop_long"))
        self.assertEqual(self.code(send(b"\0" * (4 * 1024 * 1024 + 1))), (413, "audio_trop_long"))
        self.assertEqual(self.code(send(b"#EXTM3U\nfile:///etc/passwd")), (415, "audio_illisible"))
        self.assertEqual(self.code(send(b"RIFF\0\0\0\0WAVE" + b"x" * 50)), (415, "audio_illisible"))
        self.assertEqual(self.code(send(recording(3, level=0))), (422, "voix_absente"))

    def test_an_unknown_visitor_gets_45_seconds_and_one_pass(self):
        self.assertEqual(self.web.post("/transcription", content=recording(44)).status_code, 200)
        self.assertEqual(service.engine.passes, 1)
        self.assertEqual(self.stage.post("/transcription", content=recording(110)).status_code, 200)
        self.assertEqual(service.engine.passes, 2)
        self.assertEqual(self.code(self.stage.post("/transcription", content=recording(125))), (413, "audio_trop_long"))

    def test_no_audio_stays_on_disk(self):
        self.web.post("/transcription", content=recording(1))
        self.web.post("/transcription", content=b"RIFF\0\0\0\0WAVE" + b"x" * 50)
        self.assertEqual(list(Path(tempfile.gettempdir()).glob("prome-*")), [])

    def test_whisper_reads_the_whole_vocabulary(self):
        from mlx_whisper.tokenizer import get_tokenizer

        tokens = get_tokenizer(True, num_languages=100, language="fr").encode(" " + Engine().vocabulary)
        self.assertLessEqual(len(tokens), 223)

    def test_text_limits(self):
        self.assertEqual(self.web.post("/fiche", json={"texte": "panne"}).json()["symptome"], "panne")
        for body in ({}, {"texte": ""}, {"texte": "a" * 2001}, {"texte": 3}):
            self.assertEqual(self.code(self.web.post("/fiche", json=body)), (400, "requete_invalide"))
        huge = self.web.post("/fiche", json={"texte": "a" * 40_000})
        self.assertEqual(self.code(huge), (413, "entree_trop_longue"))

    def test_too_many_calls_at_once(self):
        service.line.waiting["public"] = service.MAX_WAITING
        self.assertEqual(self.code(self.web.post("/fiche", json={"texte": "panne"})), (503, "occupe"))
        # The stage has its own line.
        self.assertEqual(self.stage.post("/fiche", json={"texte": "panne"}).status_code, 200)

    def test_the_stage_keeps_the_mac_for_itself(self):
        self.assertEqual(self.web.post("/fiche", json={"texte": "panne"}).status_code, 200)
        self.assertTrue(self.stage.get("/sante").json()["ok"])
        self.assertEqual(self.code(self.web.post("/fiche", json={"texte": "panne"})), (503, "occupe"))
        self.assertEqual(self.web.get("/sante").json(), {"ok": False, "occupe": True, "index": False})
        self.assertEqual(self.stage.post("/fiche", json={"texte": "panne"}).status_code, 200)
        # Ten minutes without the stage: the public is back.
        self.assertGreater(service.line.stage_until - time.monotonic(), 590)
        service.line.stage_until = 0
        self.assertEqual(self.web.post("/fiche", json={"texte": "panne"}).status_code, 200)

    def test_public_calls_already_in_line_leave_when_the_stage_arrives(self):
        started, go_on = threading.Event(), threading.Event()

        class Slow(FakeEngine):
            def form(self, text: str) -> dict:
                if text == "first":
                    started.set()
                    go_on.wait(5)
                return super().form(text)

        service.engine = Slow()
        with ThreadPoolExecutor(3) as pool:
            first = pool.submit(self.web.post, "/fiche", json={"texte": "first"})
            started.wait(5)
            second = pool.submit(self.web.post, "/fiche", json={"texte": "second"})
            while service.line.waiting["public"] < 2:
                time.sleep(0.01)
            stage = pool.submit(self.stage.post, "/fiche", json={"texte": "stage"})
            while service.line.waiting["stage"] < 1:
                time.sleep(0.01)
            go_on.set()
        self.assertEqual(first.result().status_code, 200)
        self.assertEqual(self.code(second.result()), (503, "occupe"))
        self.assertEqual(stage.result().json()["symptome"], "stage")

    def test_health_tells_when_the_models_do_not_work(self):
        service.line.job_since = time.monotonic() - service.MAX_AGE - 1
        self.assertFalse(self.web.get("/sante").json()["ok"])
        service.line.job_since = None
        self.assertTrue(self.web.get("/sante").json()["ok"])
        self.ollama.server.shutdown()
        self.ollama.server.server_close()
        self.assertFalse(self.web.get("/sante").json()["ok"])

    def test_health_heals_itself_when_the_models_left_ollama(self):
        for gone in ({"ministral-3:3b"}, {"bge-m3:latest"}, {"ministral-3:3b", "bge-m3:latest"}):
            self.ollama.held -= gone
            self.assertEqual(self.web.get("/sante").json()["ok"], "ministral-3:3b" not in gone)
            limit = time.monotonic() + 5
            while self.ollama.held != {"ministral-3:3b", "bge-m3:latest"} and time.monotonic() < limit:
                self.web.get("/sante")
                time.sleep(0.02)
            self.assertEqual(self.ollama.held, {"ministral-3:3b", "bge-m3:latest"})
            self.assertTrue(self.web.get("/sante").json()["ok"])

    def test_a_clean_stop_leaves_the_models_to_the_other_services(self):
        class Quiet(Engine):
            def load(self) -> None:
                pass

        real, service.Engine = service.Engine, Quiet
        try:
            with TestClient(service.app):
                pass
        finally:
            service.Engine = real
        self.assertEqual(self.ollama.held, {"ministral-3:3b", "bge-m3:latest"})

    def test_sounds_left_by_a_killed_service_are_deleted(self):
        old, fresh = (Path(tempfile.mkstemp(prefix="prome-", suffix=".audio")[1]) for _ in range(2))
        os.utime(old, (time.time() - 90,) * 2)
        service.forget_old_sounds()
        self.assertEqual([old.exists(), fresh.exists()], [False, True])
        fresh.unlink()


if __name__ == "__main__":
    unittest.main()
