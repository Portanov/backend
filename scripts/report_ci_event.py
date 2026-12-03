import base64
import json
import os
import sys
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def required(name):
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in {"test", "deployment"}:
        raise RuntimeError("Usage: report_ci_event.py test|deployment")

    base_url = required("OPENOBSERVE_URL").rstrip("/")
    email = required("OPENOBSERVE_ROOT_EMAIL")
    password = required("OPENOBSERVE_ROOT_PASSWORD")
    event_type = sys.argv[1]
    run_url = (
        f"{os.environ.get('GITHUB_SERVER_URL', '').rstrip('/')}/"
        f"{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/"
        f"{os.environ.get('GITHUB_RUN_ID', '')}"
    )
    record = {
        "_timestamp": datetime.now(timezone.utc).isoformat(),
        "event_type": event_type,
        "status": required("CI_STATUS"),
        "commit": required("GITHUB_SHA"),
        "branch": required("GITHUB_REF_NAME"),
        "actor": required("GITHUB_ACTOR"),
        "workflow": os.environ.get("GITHUB_WORKFLOW", ""),
        "run_id": os.environ.get("GITHUB_RUN_ID", ""),
        "run_url": run_url,
    }
    credentials = base64.b64encode(f"{email}:{password}".encode()).decode()
    url = f"{base_url}/api/default/ci_cd_events/_json"
    request = Request(
        url,
        data=json.dumps([record]).encode(),
        headers={
            "Authorization": f"Basic {credentials}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=60) as response:
            result = json.loads(response.read())
    except HTTPError as error:
        raise RuntimeError(f"OpenObserve rejected the {event_type} event (HTTP {error.code}).") from error
    except URLError as error:
        raise RuntimeError(f"Could not send the {event_type} event to OpenObserve: {error.reason}") from error
    except TimeoutError as error:
        raise RuntimeError(f"OpenObserve request for the {event_type} event timed out.") from error

    stream_status = result.get("status", [])
    if result.get("code") != 200 or not stream_status:
        raise RuntimeError(f"OpenObserve did not confirm ingestion of the {event_type} event.")
    if stream_status[0].get("failed", 0) or not stream_status[0].get("successful", 0):
        raise RuntimeError(f"OpenObserve failed to ingest the {event_type} event.")

    print(f"Recorded {event_type} event in OpenObserve (status={record['status']}).")


if __name__ == "__main__":
    main()
