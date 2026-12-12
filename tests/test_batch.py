import hashlib
import io
import time
from uuid import uuid4
from zipfile import ZipFile

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT

ORIGIN = "http://127.0.0.1:8765"
HEADERS = {"Authorization": "Bearer batch", "Origin": ORIGIN}


def test_batch_recovery_and_controls(tmp_path):
    app = create_app(tmp_path, "batch")
    job = str(uuid4())
    url = "/api/jobs/" + job
    with TestClient(app, base_url=ORIGIN, headers=HEADERS) as client:
        room, art = client.post("/api/sample").json()
        layout = {**DEFAULT_LAYOUT, "backgroundId": room["id"], "artworkId": art["id"]}
        template = client.post("/api/templates", json={"title": "Sample", "layout": layout}).json()
        item = {"name": "one", "mapping": {"poster": art["id"]}, "revision": 1, "templateId": template["templateId"]}
        payload = {"id": job, "title": "Sample", "items": [item, {**item, "name": "two"}]}
        assert client.post("/api/jobs/preflight", json=payload).json()["files"] == ["one.png", "two.png"]
        assert client.post("/api/jobs/preflight", json={**payload, "items": [item, item]}).status_code == 422
        assert client.post("/api/jobs/preflight", json={**payload, "items": [{**item, "mapping": {}}]}).status_code == 422
        # Reproduce the durable state at the exact process-loss boundary.
        app.state.scheduler.stop.set()
        app.state.scheduler.wake.set()
        app.state.scheduler.thread.join()
        assert client.post("/api/jobs", json=payload).status_code == 201
        assert client.post("/api/jobs", json=payload).status_code == 201
        assert client.post(url + "/pause").json()["state"] == "paused"
        assert client.post(url + "/resume").json()["state"] == "queued"
        data = client.post("/api/render", json=layout).content
        directory = tmp_path / "outputs" / job
        directory.mkdir(parents=True)
        (directory / "one.png").write_bytes(data)
        timestamp = (directory / "one.png").stat().st_mtime_ns
        with app.state.engine.begin() as db:
            db.exec_driver_sql("UPDATE jobs SET state='running'")
            db.exec_driver_sql("UPDATE job_items SET digest=? WHERE idx=0", (hashlib.sha256(data).hexdigest(),))
        (directory / "two.png").write_bytes(b"existing")
    with TestClient(app, base_url=ORIGIN, headers=HEADERS) as client:
        def wait(state):
            limit = time.monotonic() + 30
            while time.monotonic() < limit:
                job_state = client.get("/api/jobs").json()["jobs"][0]
                if job_state["state"] == state:
                    return job_state
                time.sleep(.05)
            raise AssertionError(job_state)

        assert wait("failed")["done"] == 1
        assert (directory / "two.png").read_bytes() == b"existing"
        (directory / "two.png").unlink()
        assert client.post(url + "/retry").json()["state"] == "queued"
        assert wait("succeeded")["done"] == 2
        assert (directory / "one.png").stat().st_mtime_ns == timestamp
        assert client.get(url + "/files/1").content == data
        assert len(client.get(url + "/manifest").json()["items"]) == 2
        with ZipFile(io.BytesIO(client.get(url + "/zip").content)) as archive:
            assert archive.read("images/one.png") == archive.read("images/two.png") == data
