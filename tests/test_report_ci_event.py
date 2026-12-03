from unittest.mock import Mock

import pytest

from scripts import report_ci_event


def test_main_reports_openobserve_timeout(monkeypatch):
    monkeypatch.setattr("sys.argv", ["report_ci_event.py", "test"])
    monkeypatch.setenv("OPENOBSERVE_URL", "https://openobserve.example")
    monkeypatch.setenv("OPENOBSERVE_ROOT_EMAIL", "ci@example.com")
    monkeypatch.setenv("OPENOBSERVE_ROOT_PASSWORD", "test-password")
    monkeypatch.setenv("CI_STATUS", "success")
    monkeypatch.setenv("GITHUB_SHA", "abc123")
    monkeypatch.setenv("GITHUB_REF_NAME", "main")
    monkeypatch.setenv("GITHUB_ACTOR", "ci")
    monkeypatch.setattr(report_ci_event, "urlopen", Mock(side_effect=TimeoutError))

    with pytest.raises(RuntimeError, match="OpenObserve request for the test event timed out"):
        report_ci_event.main()
