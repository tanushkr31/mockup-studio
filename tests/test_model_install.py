import hashlib
import io
import json
from threading import Event

import pytest
from fastapi.testclient import TestClient
from mockup_studio import model_install
from mockup_studio.app import create_app


@pytest.fixture
def catalogue(monkeypatch):
    files = {"runtime.zip": b"runtime", "model.safetensors": b"tiny test model"}

    def spec(name):
        data = files[name]
        return {"name": name, "size": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                "url": "https://example.invalid/" + name, "license": "https://example.invalid/license"}

    result = {"revision": "test", "runtime": spec("runtime.zip"),
              "models": {"sd15": spec("model.safetensors"), "sdxl": spec("model.safetensors")}}
    monkeypatch.setattr(model_install, "catalogue", result)
    monkeypatch.setattr("mockup_studio.scenes.catalogue", result)
    return files


class Response(io.BytesIO):
    def __init__(self, data, offset=0):
        super().__init__(data[offset:])
        self.status = 206
        self.headers = {"Content-Range": f"bytes {offset}-{len(data)-1}/{len(data)}"}

    def geturl(self):
        return "https://example.invalid/file"


def wait(manager):
    manager.thread.join(timeout=5)
    assert not manager.thread.is_alive()
    return manager.snapshot()


def test_install_resume_integrity_reuse_and_opt_in(tmp_path, monkeypatch, catalogue):
    requests = []

    def download(request, **_):
        name = request.full_url.rsplit("/", 1)[1]
        offset = int(request.headers["Range"].split("=")[1].split("-")[0])
        requests.append((name, offset))
        return Response(catalogue[name], offset)

    monkeypatch.setattr(model_install, "urlopen", download)
    folder = tmp_path / "models"
    folder.mkdir()
    (folder / "model.safetensors.partial").write_bytes(catalogue["model.safetensors"][:4])
    app = create_app(tmp_path, "install")
    with TestClient(app, base_url="http://127.0.0.1:8765",
                    headers={"Authorization": "Bearer install", "Origin": "http://127.0.0.1:8765"}) as client:
        assert client.get("/api/model-install").json()["installation"]["state"] == "idle"
        assert client.post("/api/model-install", json={"model": "sd15"}).status_code == 422
        assert client.post("/api/model-install", json={"model": "../other", "acceptDownload": True}).status_code == 422
        assert not requests
        assert client.post("/api/model-install", json={"model": "sd15", "acceptDownload": True}).status_code == 202
        assert wait(app.state.model_install)["state"] == "complete"
        assert requests == [("runtime.zip", 0), ("model.safetensors", 4)]
        assert client.get("/api/model-install").json()["models"]["sd15"]["present"]
        app.state.model_install.start("sd15")
        assert wait(app.state.model_install)["state"] == "complete"
        assert len(requests) == 2
        (folder / "model.safetensors").write_bytes(b"existing user file")
        app.state.model_install.start("sd15")
        assert wait(app.state.model_install)["state"] == "failed"
        assert (folder / "model.safetensors").read_bytes() == b"existing user file"


def test_cancel_conflict_recovery_and_bad_resume(tmp_path, monkeypatch, catalogue):
    entered, release = Event(), Event()

    def blocked(*_, **__):
        entered.set()
        assert release.wait(5)
        return Response(catalogue["runtime.zip"])

    monkeypatch.setattr(model_install, "urlopen", blocked)
    manager = model_install.Installation(tmp_path)
    manager.start("sd15")
    assert entered.wait(5)
    with pytest.raises(model_install.HTTPException) as conflict:
        manager.start("sdxl")
    assert conflict.value.status_code == 409
    manager.stop()
    release.set()
    assert wait(manager)["state"] == "cancelled"
    assert not (tmp_path / "models/runtime.zip").exists()
    manager.update(state="downloading")
    recovered = model_install.Installation(tmp_path)
    assert recovered.snapshot()["state"] == "interrupted"
    assert json.loads((tmp_path / "model-install.json").read_text())["state"] == "interrupted"
    (tmp_path / "models/runtime.zip.partial").write_bytes(b"run")
    response = Response(catalogue["runtime.zip"])
    response.status = 200
    monkeypatch.setattr(model_install, "urlopen", lambda *_, **__: response)
    recovered.start("sd15")
    assert wait(recovered)["state"] == "failed"
    assert (tmp_path / "models/runtime.zip.partial").read_bytes() == b"run"


def test_bad_hash_and_storage_failure(tmp_path, monkeypatch, catalogue):
    monkeypatch.setattr(model_install, "urlopen", lambda *_, **__: Response(b"corrupt"))
    manager = model_install.Installation(tmp_path)
    manager.start("sd15")
    assert "Checksum mismatch" in wait(manager)["error"]
    assert not (tmp_path / "models/runtime.zip").exists()
    (tmp_path / "models/runtime.zip.partial").unlink()
    monkeypatch.setattr(model_install.shutil, "disk_usage", lambda _: type("Disk", (), {"free": 0})())
    manager.start("sd15")
    assert "Insufficient storage" in wait(manager)["error"]
