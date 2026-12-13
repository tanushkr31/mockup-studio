import hashlib
import io
from errno import ENOSPC

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.assets import atomic_copy, file_path
from mockup_studio.contracts import DEFAULT_LAYOUT
from PIL import Image

ORIGIN = "http://127.0.0.1:8765"
AUTH = {"Authorization": "Bearer smoke-token", "Origin": ORIGIN}


def test_import_above_old_byte_limit_preserves_original_and_dimensions(tmp_path):
    buffer = io.BytesIO()
    Image.new("RGB", (3000, 3000), "#ba3548").save(buffer, "PNG", compress_level=0)
    data = buffer.getvalue()
    assert len(data) > 24 * 1024 * 1024
    digest = hashlib.sha256(data).hexdigest()
    with TestClient(create_app(tmp_path, "smoke-token"), base_url=ORIGIN, headers=AUTH) as client:
        response = client.post(
            "/api/assets", headers={"x-asset-name": "large-poster.png"},
            content=(data[index:index + 1024 * 1024] for index in range(0, len(data), 1024 * 1024)),
        )
        assert response.status_code == 200, response.text
        asset = response.json()
        assert (asset["width"], asset["height"], asset["bytes"]) == (3000, 3000, len(data))
        assert asset["id"] == digest
        assert file_path(tmp_path, digest, "originals").read_bytes() == data
        thumbnail = client.get(f"/api/assets/{digest}/thumbnail")
        assert Image.open(io.BytesIO(thumbnail.content)).size == (320, 320)
        duplicate = client.post("/api/assets", content=data,
                                headers={"x-asset-name": "duplicate.png"})
        assert duplicate.json()["id"] == digest
        room = client.post("/api/sample").json()[0]
        layout = {**DEFAULT_LAYOUT, "backgroundId": room["id"], "artworkId": digest}
        response = client.post("/api/templates", json={
            "title": "Large poster", "tags": [], "sourceNotes": "Synthetic regression fixture",
            "exportFormat": "png", "layout": layout,
        })
        assert response.status_code == 201, response.text
        template = response.json()
        package = client.get(f'/api/templates/{template["templateId"]}/revisions/1/package')
        assert package.status_code == 200
        with TestClient(create_app(tmp_path / "target", "smoke-token"),
                        base_url=ORIGIN, headers=AUTH) as target:
            imported = target.post("/api/templates/import", content=package.content)
            assert imported.status_code == 201, imported.text
            assert file_path(tmp_path / "target", digest, "originals").read_bytes() == data


def test_disk_full_reports_actionable_error_and_allows_retry(tmp_path, monkeypatch):
    buffer = io.BytesIO()
    Image.new("RGB", (12, 12)).save(buffer, "PNG")
    data = buffer.getvalue()

    def full_disk(*_args):
        raise OSError(ENOSPC, "Disk full")

    with TestClient(create_app(tmp_path, "smoke-token"), base_url=ORIGIN, headers=AUTH) as client:
        with monkeypatch.context() as patch:
            patch.setattr("mockup_studio.assets.atomic_copy", full_disk)
            response = client.post("/api/assets", content=data,
                                   headers={"x-asset-name": "poster.png"})
        assert response.status_code == 507
        assert "Free space" in response.json()["message"]
        assert client.post("/api/assets", content=data,
                           headers={"x-asset-name": "poster.png"}).status_code == 200
        with monkeypatch.context() as patch:
            patch.setattr("mockup_studio.assets.MAX_PIXELS", 100)
            response = client.post("/api/assets", content=data + b"different hash",
                                   headers={"x-asset-name": "oversized.png"})
        assert response.status_code == 413
        assert "12 × 12 px" in response.json()["message"]


def test_original_copy_is_bounded_and_does_not_overwrite(tmp_path, monkeypatch):
    source, destination = tmp_path / "source", tmp_path / "original"
    data = b"poster" * 200_000
    source.write_bytes(data)

    def reject_read_bytes(_self):
        raise AssertionError("Original must be streamed")

    with monkeypatch.context() as patch:
        patch.setattr(type(source), "read_bytes", reject_read_bytes)
        atomic_copy(destination, source)
    assert destination.read_bytes() == data
    source.write_bytes(b"replacement")
    atomic_copy(destination, source)
    assert destination.read_bytes() == data
    assert {path.name for path in tmp_path.iterdir()} == {"source", "original"}
