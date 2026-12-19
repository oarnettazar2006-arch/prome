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

        self.stage = TestClient(service.app, headers={"x-prome-secret": SECRET, "x-prome-scene": "1"})

    def machines(self) -> list[str]:
        return [f["machineId"] for f in self.web.get("/dossiers").json()["dossiers"]]

    def test_the_secret_comes_first(self):
        stranger = TestClient(service.app)
        self.assertEqual(stranger.get("/dossiers").status_code, 401)
        self.assertEqual(stranger.post("/dossiers", json=JOB).status_code, 401)
        self.assertFalse(dossiers.FILE.exists())

    def test_kept_on_disk_newest_first(self):
        self.assertEqual(self.machines(), [])
        self.assertEqual(self.web.post("/dossiers", json=JOB).status_code, 201)
        self.web.post("/dossiers", json={**JOB, "machineId": "EQ-1", "technicien": "E084", "date": "2026-12-02"})
        self.assertEqual(self.machines(), ["EQ-1", "EQ-242112"])
        self.assertEqual([f.name for f in dossiers.FILE.parent.iterdir()], ["dossiers.json"])

    def test_accepting_again_replaces(self):
        self.web.post("/dossiers", json=JOB)
        self.web.post("/dossiers", json={**JOB, "technicien": "E084"})
        kept = self.web.get("/dossiers").json()["dossiers"]
        self.assertEqual([f["technicien"] for f in kept], ["E084"])

    def test_the_public_never_writes_on_the_phone_of_the_stage(self):
        self.stage.post("/dossiers", json=JOB)
        self.web.post("/dossiers", json={**JOB, "symptome": "a joke"})
        words = lambda web: [f["symptome"] for f in web.get("/dossiers").json()["dossiers"]]  # noqa: E731
        self.assertEqual(words(self.stage), ["ne fait plus de glace"])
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

    def test_the_file_stays_small_and_the_public_never_pushes_the_stage_out(self):
        self.stage.post("/dossiers", json=JOB)
        for n in range(dossiers.MAX_KEPT + 5):
            self.web.post("/dossiers", json={**JOB, "machineId": f"EQ-{n}"})
        self.assertEqual(len(self.machines()), dossiers.MAX_KEPT)
        self.assertEqual([f["machineId"] for f in self.stage.get("/dossiers").json()["dossiers"]], ["EQ-242112"])

    def test_a_damaged_file_is_put_aside_and_the_list_starts_again(self):
        for n, damaged in enumerate(("", '[{"machineId": "EQ', "null", '{"a": 1}', "[1]")):
            dossiers.FILE.write_text(damaged, encoding="utf8")
            self.assertEqual(self.machines(), [], damaged)
            self.assertEqual(self.web.post("/dossiers", json=JOB).status_code, 201, damaged)
            self.assertEqual(self.machines(), ["EQ-242112"])
            aside = list(dossiers.FILE.parent.glob("dossiers-abime-*.json"))
            self.assertEqual([f.read_text(encoding="utf8") for f in aside], [damaged], n)
            aside[0].unlink()


if __name__ == "__main__":
    unittest.main()
