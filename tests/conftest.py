import os
import socket
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="session")
def base_url(tmp_path_factory):
    configured_url = os.environ.get("PLAYWRIGHT_BASE_URL")
    server = None
    log_file = None

    if configured_url:
        url = configured_url.rstrip("/")
    else:
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]

        url = f"http://127.0.0.1:{port}"
        environment = os.environ.copy()
        environment["PORT"] = str(port)
        environment["OTEL_EXPORTER_OTLP_ENDPOINT"] = ""
        log_path = tmp_path_factory.mktemp("backend") / "server.log"
        log_file = log_path.open("wb")
        server = subprocess.Popen(
            ["node", "src/server.js"],
            cwd=ROOT,
            env=environment,
            stdout=log_file,
            stderr=subprocess.STDOUT,
        )

    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:
        if server and server.poll() is not None:
            log_file.flush()
            log_file.close()
            raise RuntimeError(f"Backend exited before becoming ready. Logs: {log_path.read_text(errors='replace')}")
        try:
            with urllib.request.urlopen(f"{url}/api/health", timeout=2) as response:
                if response.status == 200:
                    break
        except (urllib.error.URLError, TimeoutError):
            time.sleep(0.5)
    else:
        logs = ""
        if log_file:
            log_file.flush()
            logs = log_path.read_text(errors="replace")
            if server and server.poll() is None:
                server.terminate()
                try:
                    server.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait(timeout=5)
            log_file.close()
        raise TimeoutError(f"Backend did not become ready at {url}. Logs: {logs}")

    yield url

    if server:
        server.terminate()
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=5)
        log_file.close()


@pytest.fixture(scope="session")
def playwright_instance():
    with sync_playwright() as playwright:
        yield playwright


@pytest.fixture(scope="session")
def browser(playwright_instance):
    instance = playwright_instance.chromium.launch()
    yield instance
    instance.close()


@pytest.fixture
def page(browser, base_url):
    context = browser.new_context()
    page = context.new_page()
    page.goto(base_url, wait_until="networkidle")
    yield page
    context.close()


@pytest.fixture
def api(playwright_instance, base_url):
    context = playwright_instance.request.new_context(base_url=base_url)
    yield context
    context.dispose()
