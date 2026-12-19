"""Doors and limits of the local service, without loading any model.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import io
import os
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

SECRET = "t" * 40
os.environ["PROME_MAC_SECRET"] = SECRET

import app as service  # noqa: E402
from engine import Engine, decode  # noqa: E402


class FakeEngine:
    """Real decoding, no model."""

    collection = None

    def transcribe(self, data: bytes) -> dict:
        return {"transcription": "bonjour", "secondes": len(decode(data)) / 16000}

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


class ServiceTest(unittest.TestCase):
    def setUp(self) -> None:
        service.engine = FakeEngine()
        self.web = TestClient(service.app, headers={"x-prome-secret": SECRET})

    def code(self, response) -> tuple[int, str]:
        return response.status_code, response.json()["error"]["code"]

    def test_every_route_needs_the_secret(self):
        for headers in ({}, {"x-prome-secret": "wrong"}, {"x-prome-secret": SECRET + "t"}):
            stranger = TestClient(service.app, headers=headers)
            for method, path in (("GET", "/sante"), ("POST", "/transcription"), ("POST", "/fiche"), ("GET", "/nope")):
                self.assertEqual(self.code(stranger.request(method, path)), (401, "non_autorise"), path)
        self.assertEqual(self.web.get("/sante").json(), {"ok": True, "index": False})

    def test_a_missing_secret_on_the_mac_closes_every_door(self):
        os.environ["PROME_MAC_SECRET"] = ""
        try:
            self.assertEqual(TestClient(service.app, headers={"x-prome-secret": ""}).get("/sante").status_code, 401)
        finally:
            os.environ["PROME_MAC_SECRET"] = SECRET

    def test_audio_limits(self):
        send = lambda data: self.web.post("/transcription", content=data)  # noqa: E731
        self.assertEqual(send(recording(3)).json(), {"transcription": "bonjour", "secondes": 3.0})
        self.assertEqual(self.code(send(recording(125))), (413, "audio_trop_long"))
        self.assertEqual(self.code(send(b"\0" * (4 * 1024 * 1024 + 1))), (413, "audio_trop_long"))
        self.assertEqual(self.code(send(b"#EXTM3U\nfile:///etc/passwd")), (415, "audio_illisible"))
        self.assertEqual(self.code(send(b"RIFF\0\0\0\0WAVE" + b"x" * 50)), (415, "audio_illisible"))
        self.assertEqual(self.code(send(recording(3, level=0))), (422, "voix_absente"))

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
        service.waiting = service.MAX_WAITING
        try:
            self.assertEqual(self.code(self.web.post("/fiche", json={"texte": "panne"})), (503, "occupe"))
        finally:
            service.waiting = 0


if __name__ == "__main__":
    unittest.main()
