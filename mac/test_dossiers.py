"""Shared job files, in a temporary file and without any model.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

SECRET = "t" * 40
os.environ["PROME_MAC_SECRET"] = SECRET

import app as service  # noqa: E402
import dossiers  # noqa: E402

JOB = {
    "machineId": "EQ-242112",
    "date": "2026-12-01",
    "creneau": "10:00-12:00",
    "symptome": "ne fait plus de glace",
    "gravite": "P1",
    "technicien": "E073",
    "pieces": ["POMPE-FRI-100"],
}


class JobFilesTest(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        # A stage request keeps the Mac for a minute: the next test must not find it taken.
        self.addCleanup(lambda: setattr(service, "line", service.Line()))
        dossiers.FILE = Path(folder.name) / "dossiers.json"
        self.web = TestClient(service.app, headers={"x-prome-secret": SECRET})

    def machines(self, query: str = "") -> list[str]:
        return [f["machineId"] for f in self.web.get("/dossiers" + query).json()["dossiers"]]

    def test_the_secret_comes_first(self):
        stranger = TestClient(service.app)
        self.assertEqual(stranger.get("/dossiers").status_code, 401)
        self.assertEqual(stranger.post("/dossiers", json=JOB).status_code, 401)
        self.assertFalse(dossiers.FILE.exists())

    def test_kept_on_disk_newest_first_and_filtered(self):
        self.assertEqual(self.machines(), [])
        self.assertEqual(self.web.post("/dossiers", json=JOB).status_code, 201)
        self.web.post("/dossiers", json={**JOB, "machineId": "EQ-1", "technicien": "E084", "date": "2026-12-02"})
        self.assertEqual(self.machines(), ["EQ-1", "EQ-242112"])
        self.assertEqual(self.machines("?technicien=E073"), ["EQ-242112"])
        self.assertEqual(self.machines("?machine=EQ-1&date=2026-12-02"), ["EQ-1"])
        self.assertEqual(self.machines("?date=2026-12-03"), [])
        self.assertEqual([f.name for f in dossiers.FILE.parent.iterdir()], ["dossiers.json"])

    def test_accepting_again_replaces(self):
        self.web.post("/dossiers", json=JOB)
        self.web.post("/dossiers", json={**JOB, "technicien": "E084"})
        kept = self.web.get("/dossiers").json()["dossiers"]
        self.assertEqual([f["technicien"] for f in kept], ["E084"])

    def test_the_public_never_writes_on_the_phone_of_the_stage(self):
        stage = TestClient(service.app, headers={"x-prome-secret": SECRET, "x-prome-scene": "1"})
        stage.post("/dossiers", json=JOB)
        self.web.post("/dossiers", json={**JOB, "symptome": "a joke"})
        words = lambda web: [f["symptome"] for f in web.get("/dossiers").json()["dossiers"]]  # noqa: E731
        self.assertEqual(words(stage), ["ne fait plus de glace"])
        self.assertEqual(words(self.web), ["a joke"])

    def test_refused(self):
        for change in (
            {"machineId": "<script>"},
            {"date": "demain"},
            {"symptome": "a" * 121},
            {"gravite": "P9"},
            {"pieces": ["A"] * 4},
            {"extra": "x"},
        ):
            self.assertEqual(self.web.post("/dossiers", json={**JOB, **change}).status_code, 400, change)
        self.assertEqual(self.machines(), [])

    def test_the_file_stays_small(self):
        for n in range(dossiers.MAX_KEPT + 5):
            self.web.post("/dossiers", json={**JOB, "machineId": f"EQ-{n}"})
        self.assertEqual(len(dossiers.read_all()), dossiers.MAX_KEPT)


if __name__ == "__main__":
    unittest.main()
