import json
import multiprocessing
import os
import sqlite3
import time
from uuid import uuid4

from fastapi.testclient import TestClient
from mockup_studio import batches
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT

ORIGIN = "http://127.0.0.1:8765"
HEADERS = {"Authorization": "Bearer crash-test", "Origin": ORIGIN}


def crash_after_publish(root, job):
    publish = batches.atomic_bytes

    def crash(path, data, **kwargs):
        publish(path, data, **kwargs)
        os._exit(41)

    batches.atomic_bytes = crash
    with TestClient(create_app(root, "crash-test"), base_url=ORIGIN, headers=HEADERS) as client:
        room, art = client.post("/api/sample").json()
        template = client.post("/api/templates", json={"title": "Crash check", "layout": {
            **DEFAULT_LAYOUT, "backgroundId": room["id"], "artworkId": art["id"]}}).json()
        items = [{"name": name, "templateId": template["templateId"], "revision": 1, "mapping": {"poster": art["id"]}}
                 for name in ["first", "second"]]
        client.post("/api/jobs", json={"id": job, "title": "Crash check", "items": items}).raise_for_status()
        time.sleep(30)


def test_hard_process_loss_reconciles_published_output(tmp_path):
    job = str(uuid4())
    child = multiprocessing.get_context("spawn").Process(target=crash_after_publish, args=(tmp_path, job))
    child.start()
    child.join(45)
    if child.is_alive():
        child.terminate()
        child.join()
    assert child.exitcode == 41
    path = tmp_path / "outputs" / job / "first.png"
    published = path.stat().st_mtime_ns
    with sqlite3.connect(tmp_path / "db/studio.sqlite3") as db:
        assert db.execute("SELECT state,done FROM jobs").fetchone() == ("running", 0)
    with TestClient(create_app(tmp_path, "crash-test"), base_url=ORIGIN, headers=HEADERS) as client:
        end = time.monotonic() + 30
        while time.monotonic() < end:
            state = client.get("/api/jobs").json()["jobs"][0]
            if state["state"] in {"succeeded", "failed"}:
                break
            time.sleep(.1)
        assert state["state"] == "succeeded", json.dumps(state)
        assert path.stat().st_mtime_ns == published
        assert path.read_bytes() == path.with_name("second.png").read_bytes()
