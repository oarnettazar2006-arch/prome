"""Doors of POST /compte-rendu and the checks of its answer, without loading any model.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import os
import unittest

from fastapi.testclient import TestClient

os.environ.setdefault("PROME_MAC_SECRET", "r" * 40)
SECRET = os.environ["PROME_MAC_SECRET"]

import app as service  # noqa: E402
from report import checked  # noqa: E402


class FakeEngine:
    collection = None

    def report(self, text: str) -> dict:
        return {"resultat": "resolu", "cause": None, "texte": text}


class ReportTest(unittest.TestCase):
    def setUp(self) -> None:
        service.engine = FakeEngine()
        self.web = TestClient(service.app, headers={"x-prome-secret": SECRET})

    def test_the_route_needs_the_secret_and_a_text(self):
        stranger = TestClient(service.app)
        self.assertEqual(stranger.post("/compte-rendu", json={"texte": "ok"}).status_code, 401)
        self.assertEqual(self.web.post("/compte-rendu", json={"texte": "Pompe changée."}).json()["resultat"], "resolu")
        self.assertEqual(self.web.post("/compte-rendu", json={"texte": ""}).status_code, 400)
        self.assertEqual(self.web.post("/compte-rendu", json={"texte": "x" * 2001}).status_code, 400)

    def test_nothing_outside_the_closed_lists_gets_through(self):
        self.assertEqual(
            checked({"resultat": "gratuit", "cause": 12, "texte": " une phrase "}),
            {"resultat": None, "cause": None, "texte": "une phrase"},
        )
        self.assertEqual(checked({"resultat": "devis_a_faire", "cause": "x" * 500, "texte": None})["cause"], "x" * 120)


if __name__ == "__main__":
    unittest.main()
