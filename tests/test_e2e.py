import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _wait_health(url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url + "/v1/health", timeout=1) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.1)
    raise AssertionError("mock server did not start")


def test_ingestor_streams_into_sqlite(tmp_path):
    port = _free_port()
    server = subprocess.Popen(
        [sys.executable, "-m", "tools.mock_server", "--port", str(port)],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    db = tmp_path / "state.db"
    try:
        _wait_health("http://127.0.0.1:%d" % port)
        result = subprocess.run(
            [
                sys.executable,
                "-m",
                "ground.ingestor",
                "--url",
                "http://127.0.0.1:%d" % port,
                "--token",
                "sr-mock",
                "--db",
                str(db),
                "--max-ticks",
                "3",
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=40,
        )
        assert result.returncode == 0, result.stderr
        assert db.exists()
    finally:
        server.terminate()
        server.wait(timeout=10)

    from ground.ingestor.db import Store

    store = Store(str(db))
    try:
        assert store.count("telemetry_pulse") >= 3
        assert store.last_seq() >= 3
    finally:
        store.close()
