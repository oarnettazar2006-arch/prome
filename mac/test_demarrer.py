"""The start script, with fake programs in a temporary folder: no model, no tunnel, no real secret.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import os
import re
import shutil
import signal
import stat
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "demarrer.sh"

# Each fake writes down its process number, then sleeps until it is stopped.
SLEEPER = '#!/bin/bash\necho $$ > "$FAKES/{name}.pid"\n{before}\nexec sleep 600\n'
CURL = """#!/bin/bash
[ -t 0 ] || secret="$(cat 2>/dev/null)"
case "$*" in
  *api/tags*) printf '{"models":[{"name":"ministral-3:3b"},{"name":"bge-m3:latest"}]}' ;;
  *http_code*) printf 401 ;;
  *sante*) case "$secret" in *x-prome-secret*) printf '{"ok":true,"occupe":false,"index":true}' ;; esac ;;
esac
"""
PROGRAMS = {
    "curl": CURL,
    "ngrok": SLEEPER.format(
        name="ngrok",
        before='[ -n "${NGROK_FAILS:-}" ] && exit 1\nprintf \'{"msg":"started tunnel","url":"https://fake.test"}\\n\'',
    ),
    "lsof": "#!/bin/bash\nexit 1\n",
    "caffeinate": "#!/bin/bash\nexit 0\n",
    "pbcopy": '#!/bin/bash\ncat > "$FAKES/clipboard"\n',
}


def alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False


class StartScriptTest(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.fakes = self.root / "bin"
        for path in ("bin", "mac/.venv/bin", "frontend"):
            (self.root / path).mkdir(parents=True)
        shutil.copy(SCRIPT, self.root / "mac/demarrer.sh")
        for name, text in PROGRAMS.items():
            self.program(self.fakes / name, text)
        self.program(self.root / "mac/.venv/bin/python", SLEEPER.format(name="service", before=""))
        self.secrets = self.root / "frontend/.env.local"
        self.screen = self.root / "screen"

    def program(self, path: Path, text: str) -> None:
        path.write_text(text, encoding="utf8")
        path.chmod(0o755)

    def launch(self, *arguments: str, **more: str) -> subprocess.Popen:
        mine = {k: v for k, v in os.environ.items() if not k.startswith("PROME_")}
        env = {**mine, "PATH": f"{self.fakes}:{os.environ['PATH']}", "FAKES": str(self.fakes), **more}
        with self.screen.open("w") as screen:
            script = subprocess.Popen(
                ["/bin/bash", str(self.root / "mac/demarrer.sh"), *arguments],
                stdin=subprocess.DEVNULL, stdout=screen, stderr=subprocess.STDOUT, env=env, start_new_session=True,
            )  # fmt: skip
        self.addCleanup(self.clean, script)
        return script

    def clean(self, script: subprocess.Popen) -> None:
        for pid in (script.pid, *self.pids().values()):
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
        script.wait()

    def pids(self) -> dict[str, int]:
        return {f.stem: int(f.read_text()) for f in self.fakes.glob("*.pid")}

    def until(self, what, seconds: float = 12) -> bool:
        limit = time.monotonic() + seconds
        while time.monotonic() < limit:
            if what():
                return True
            time.sleep(0.05)
        return False

    def ready(self) -> bool:
        return self.until(lambda: "Vérifié à" in self.screen.read_text(encoding="utf8"))

    def left_on_screen(self) -> str:
        """What a person still reads: the script wipes the screen before each state."""
        last = self.screen.read_text(encoding="utf8").split("\x1b[2J\x1b[H")[-1]
        return re.sub(r"\x1b\[[0-9;]*m", "", last)

    def test_a_clean_stop_stops_everything(self):
        script = self.launch()
        self.assertTrue(self.ready(), self.screen.read_text(encoding="utf8"))
        pids = self.pids()
        self.assertEqual(set(pids), {"ngrok", "service"})
        script.terminate()
        script.wait(10)
        self.assertFalse(any(map(alive, pids.values())))
        self.assertIn("Plus rien n'est ouvert", self.left_on_screen())

    def test_killed_the_tunnel_and_the_service_close_by_themselves(self):
        script = self.launch()
        self.assertTrue(self.ready())
        pids = self.pids()
        script.kill()
        script.wait()
        self.assertTrue(self.until(lambda: not any(map(alive, pids.values())), 10), "still open after a kill")

    def test_the_reason_of_a_failure_stays_on_the_screen(self):
        script = self.launch(NGROK_FAILS="1")
        self.assertEqual(script.wait(30), 1)
        self.assertIn("Le tunnel ne s'ouvre pas", self.left_on_screen())
        script = self.launch()
        self.assertTrue(self.ready())
        os.kill(self.pids()["service"], signal.SIGKILL)
        self.assertEqual(script.wait(20), 1)
        self.assertIn("Les modèles se sont arrêtés", self.left_on_screen())

    def test_secrets_are_made_once_and_the_file_is_private(self):
        self.secrets.write_text("ANTHROPIC_API_KEY=fake\nOTHER=1", encoding="utf8")
        self.secrets.chmod(0o644)
        script = self.launch()
        self.assertTrue(self.ready())
        lines = dict(line.split("=", 1) for line in self.secrets.read_text(encoding="utf8").splitlines())
        self.assertEqual((lines["ANTHROPIC_API_KEY"], lines["OTHER"]), ("fake", "1"))
        self.assertEqual((len(lines["PROME_MAC_SECRET"]), len(lines["PROME_SCENE_KEY"])), (64, 64))
        self.assertNotEqual(lines["PROME_MAC_SECRET"], lines["PROME_SCENE_KEY"])
        self.assertEqual(stat.S_IMODE(self.secrets.stat().st_mode), 0o600)
        self.assertEqual([f.name for f in self.secrets.parent.iterdir()], [".env.local"])
        shown = self.screen.read_text(encoding="utf8")
        self.assertFalse(any(lines[name] in shown for name in ("PROME_MAC_SECRET", "PROME_SCENE_KEY")))
        script.terminate()
        script.wait(10)
        # A new key for the stage, and nothing else changes.
        self.assertEqual(self.launch("--changer-cle").wait(10), 0)
        after = dict(line.split("=", 1) for line in self.secrets.read_text(encoding="utf8").splitlines())
        self.assertNotEqual(after.pop("PROME_SCENE_KEY"), lines.pop("PROME_SCENE_KEY"))
        self.assertEqual(after, lines)

    def test_a_full_disk_never_empties_the_secrets(self):
        before = "ANTHROPIC_API_KEY=fake\nOTHER=1\n"
        self.secrets.write_text(before, encoding="utf8")
        self.program(self.fakes / "mktemp", "#!/bin/bash\nexit 1\n")
        script = self.launch()
        self.until(lambda: script.poll() is not None or "Vérifié à" in self.screen.read_text(encoding="utf8"))
        self.assertEqual(self.secrets.read_text(encoding="utf8"), before)
        self.assertEqual(script.poll(), 1)


if __name__ == "__main__":
    unittest.main()
