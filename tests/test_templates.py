import io
import json
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from copy import deepcopy
from zipfile import ZipFile

import pytest
from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

ORIGIN = "http://127.0.0.1:8765"
AUTH = {"Authorization": "Bearer template-test", "Origin": ORIGIN}


def studio(root):
    return TestClient(create_app(root, "template-test"), base_url=ORIGIN, headers=AUTH)


def make_template(client):
    room, poster = client.post("/api/sample").json()
    def slot(index, x):
        return {"id": f"slot-{index}", "label": f"Panel {index}", "xMm": x, "yMm": 80,
                "artworkWidthMm": 297, "artworkHeightMm": 420, "rotationDeg": 0, "frame": "none",
                "borderMm": 0, "fit": "contain", "artworkId": None, "groupId": "triptych"}
    corners = [{"x": .12, "y": .15}, {"x": .85, "y": .12}, {"x": .85, "y": .65}, {"x": .12, "y": .67}]
    wall = {"widthMm": 1250, "heightMm": 650, "calibrated": True, "corners": corners,
            "minGapMm": 30, "allowOverlap": False, "obstacles": [],
            "slots": [slot(i, 100 + i * 327) for i in range(3)],
            "splitGroups": [{"id": "triptych", "artworkId": poster["id"], "gapPolicy": "no-image-loss"}]}
    layout = {**DEFAULT_LAYOUT, "backgroundId": room["id"], "wall": wall}
    payload = {"title": "Foyer triptych", "tags": ["Étage", "A3", "a3"], "sourceNotes": "Studio test fixture",
               "exportFormat": "webp", "layout": layout}
    response = client.post("/api/templates", json=payload)
    assert response.status_code == 201, response.text
    record = response.json()
    assert record["tags"] == ["Étage", "A3"]
    return f'/api/templates/{record["templateId"]}/revisions', payload


def get_package(client, path):
    response = client.get(path + "/package")
    assert response.status_code == 200, response.text
    assert response.headers["content-disposition"].endswith('.mockup"')
    return response.content


def test_pinned_revisions_and_package_round_trip(tmp_path):
    with ExitStack() as stack:
        source = stack.enter_context(studio(tmp_path / "source"))
        target = stack.enter_context(studio(tmp_path / "target"))
        assert target.get("/api/assets").json() == []
        versions, payload = make_template(source)
        first = source.get(versions + "/1").json()
        assert first["layout"] == payload["layout"]
        assert first["preview"]["bytes"] == len(source.get(versions + "/1/thumbnail").content)
        assert len(source.get("/api/templates", params={"q": "ÉTAGE"}).json()["items"]) == 1
        assert len(source.get("/api/templates", params={"q": "foyer"}).json()["items"]) == 1
        assert source.get("/api/templates", params={"q": "missing"}).json()["items"] == []

        second = deepcopy(payload)
        second["title"] = "Foyer, revised"
        second["layout"]["wall"]["splitGroups"][0]["gapPolicy"] = "skip-gaps"
        with ThreadPoolExecutor(max_workers=2) as executor:
            responses = list(executor.map(lambda _: source.post(versions, json=second), range(2)))
        assert [item.status_code for item in responses] == [201, 201]
        assert sorted(item.json()["revision"] for item in responses) == [2, 3]
        assert [item["revision"] for item in source.get(versions).json()] == [3, 2, 1]
        assert source.get(versions + "/1").json() == first
        copy = source.post(versions + "/1/duplicate").json()
        assert copy["revision"] == 1 and copy["templateId"] != first["templateId"]

        package = get_package(source, versions + "/1")
        with ZipFile(io.BytesIO(package)) as archive:
            assert set(archive.namelist()) == {"manifest.json", "preview.webp", *(
                "assets/" + asset["id"] for asset in first["assets"])}
            manifest_bytes = archive.read("manifest.json")
            assert str(tmp_path).encode() not in manifest_bytes
            assert all("/" not in asset["name"] and "\\" not in asset["name"] for asset in first["assets"])
        imported = target.post("/api/templates/import", content=package)
        assert imported.status_code == 201, imported.text
        record = imported.json()
        assert record["templateId"] != first["templateId"] and record["revision"] == 1
        imported_path = f'/api/templates/{record["templateId"]}/revisions/1'
        result = target.get(imported_path).json()
        assert {**result, "templateId": first["templateId"]} == first
        for client, manifest in [(source, first), (target, result)]:
            render = client.post("/api/render", json=manifest["layout"])
            assert render.status_code == 200
            if client is source:
                original = render.content
            else:
                assert render.content == original
        with pytest.raises(IntegrityError), target.app.state.engine.begin() as connection:
            connection.execute(text("DELETE FROM assets WHERE id=:id"), {"id": first["backgroundId"]})


def pack(entries):
    stream = io.BytesIO()
    with ZipFile(stream, "w") as archive:
        for key, value in entries.items():
            archive.writestr(key, value)
    return stream.getvalue()


def test_bad_packages_do_not_register_templates_or_assets(tmp_path):
    with studio(tmp_path / "source") as source:
        versions, _ = make_template(source)
        with ZipFile(io.BytesIO(get_package(source, versions + "/1"))) as archive:
            entries = {name: archive.read(name) for name in archive.namelist()}
    manifest = json.loads(entries["manifest.json"])
    asset = "assets/" + manifest["assets"][0]["id"]
    original = entries[asset]
    variants = [
        {**entries, "../outside.png": b"new"},
        {**entries, "C:/users/file.png": b"new"},
        {**entries, "manifest.json": json.dumps({**manifest, "schemaVersion": 2})},
        {**entries, "manifest.json": json.dumps({**manifest, "rendererMinVersion": 2})},
        {**entries, asset: bytes([original[0] ^ 1]) + original[1:]},
        {key: data for key, data in entries.items() if key != asset},
        {**entries, "manifest.json": json.dumps({**manifest, "backgroundId": "a" * 64})},
    ]
    with studio(tmp_path / "target") as target:
        for invalid in variants:
            response = target.post("/api/templates/import", content=pack(invalid))
            assert response.status_code == 422, response.text
            assert target.get("/api/templates").json()["items"] == []
            assert target.get("/api/assets").json() == []
        assert not (tmp_path / "outside.png").exists()
