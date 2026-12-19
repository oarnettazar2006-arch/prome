"""The https door of the local network: one strange request never closes it.

Run: mac/.venv/bin/python -m unittest discover -s mac
"""

import socket
import ssl
import subprocess
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RELAY = Path(__file__).resolve().parent / "reseau_local.mjs"


class Site(BaseHTTPRequestHandler):
    """Answers with the address it was told."""

    protocol_version = "HTTP/1.1"

    def log_message(self, *_):
        pass

    def do_GET(self):
        body = f"{self.headers.get('x-real-ip')} {self.headers.get('x-forwarded-for')}".encode()
        self.send_response(200)
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class LocalNetworkTest(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        key, cert = f"{folder.name}/key", f"{folder.name}/cert"
        subprocess.run(
            ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=x", "-keyout", key, "-out", cert],
            check=True, capture_output=True,
        )  # fmt: skip
        site = ThreadingHTTPServer(("127.0.0.1", 0), Site)
        threading.Thread(target=site.serve_forever, daemon=True).start()
        self.addCleanup(site.shutdown)
        with socket.socket() as free:
            free.bind(("127.0.0.1", 0))
            self.port = free.getsockname()[1]
        self.relay = subprocess.Popen(
            ["node", str(RELAY), key, cert, str(self.port), str(site.server_address[1])], stderr=subprocess.DEVNULL
        )
        self.addCleanup(self.relay.wait)
        self.addCleanup(self.relay.kill)
        limit = time.monotonic() + 10
        while "200" not in self.ask("GET / HTTP/1.1\r\nhost: x\r\n") and time.monotonic() < limit:
            time.sleep(0.05)

    def ask(self, head: str) -> str:
        context = ssl.create_default_context()
        context.check_hostname, context.verify_mode = False, ssl.CERT_NONE
        try:
            with socket.create_connection(("127.0.0.1", self.port), 3) as plain, context.wrap_socket(plain) as door:
                door.sendall(f"{head}connection: close\r\n\r\n".encode())
                parts = []
                while part := door.recv(4096):
                    parts.append(part)
                return b"".join(parts).decode()
        except OSError:
            return ""

    def test_a_strange_request_never_closes_the_door(self):
        for strange in ("trailer: a\r\n", "te: trailers\r\n", "upgrade: websocket\r\n", "expect: 100-continue\r\n"):
            self.ask(f"GET / HTTP/1.1\r\nhost: x\r\n{strange}")
            self.assertIn(" 200 ", self.ask("GET / HTTP/1.1\r\nhost: x\r\n"), strange)
        self.assertIsNone(self.relay.poll())

    def test_a_neighbour_does_not_choose_its_address(self):
        answer = self.ask("GET / HTTP/1.1\r\nhost: x\r\nx-real-ip: 6.6.6.6\r\nx-forwarded-for: 6.6.6.6\r\n")
        self.assertIn("127.0.0.1", answer)
        self.assertNotIn("6.6.6.6", answer)


if __name__ == "__main__":
    unittest.main()
