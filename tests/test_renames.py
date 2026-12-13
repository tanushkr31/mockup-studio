from pathlib import Path

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.renames import load, save


def client_for(root):
    return TestClient(create_app(root, "test"), base_url="http://127.0.0.1:8765",
                      headers={"Authorization": "Bearer test", "Origin": "http://127.0.0.1:8765"})


def preview(client, folder, prefix="TRAVEL"):
    return client.post("/api/renames/preview", json={"folder": str(folder), "prefix": prefix})


def test_rename_preview_bytes_extensions_and_restart(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    (folder / "b.PNG").write_bytes(b"unchanged-b")
    (folder / "a.jpg").write_bytes(b"unchanged-a")
    (folder / ".hidden").write_bytes(b"hidden")
    nested = folder / "nested"
    nested.mkdir()
    (nested / "keep.jpg").write_bytes(b"nested")
    root = tmp_path / "data"
    with client_for(root) as client:
        plan = preview(client, folder).json()
        assert [r["after"] for r in plan["rows"]] == ["TRAVEL0001", "TRAVEL0002.jpg", "TRAVEL0003.PNG"]
        assert (folder / "a.jpg").read_bytes() == b"unchanged-a"
    with client_for(root) as client:
        assert client.get("/api/renames/" + plan["id"]).json() == plan
        result = client.post("/api/renames/" + plan["id"] + "/advance").json()
        assert result["state"] == "complete"
        assert client.post("/api/renames/" + plan["id"] + "/advance").json() == result
        assert (folder / "TRAVEL0002.jpg").read_bytes() == b"unchanged-a"
        assert (folder / "TRAVEL0003.PNG").read_bytes() == b"unchanged-b"
        assert (nested / "keep.jpg").read_bytes() == b"nested"
        assert preview(client, folder).json()["skipped"] == 3


def test_rename_collision_and_changed_source_are_safe(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    (folder / "a.jpg").write_bytes(b"original")
    (folder / "TRAVEL0001.jpg").mkdir()  # Directory collisions count too.
    with client_for(tmp_path / "data") as client:
        assert preview(client, folder).status_code == 409
        (folder / "TRAVEL0001.jpg").rmdir()
        plan = preview(client, folder).json()
        (folder / "a.jpg").write_bytes(b"modified")
        endpoint = "/api/renames/" + plan["id"] + "/advance"
        assert client.post(endpoint).json()["state"] == "failed"
        assert not (folder / "TRAVEL0001.jpg").exists()
        plan = preview(client, folder).json()
        (folder / "TRAVEL0001.jpg").write_bytes(b"do-not-overwrite")
        result = client.post("/api/renames/" + plan["id"] + "/advance").json()
        assert result["state"] == "failed"
        assert (folder / "TRAVEL0001.jpg").read_bytes() == b"do-not-overwrite"
        (folder / "TRAVEL0001.jpg").unlink()
        assert client.post("/api/renames/" + plan["id"] + "/advance").json()["state"] == "complete"


def test_rename_bounded_resume_and_crash_checkpoint(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    for number in range(30):
        (folder / f"image-{number:02}.jpg").write_bytes(str(number).encode())
    root = tmp_path / "data"
    with client_for(root) as client:
        plan = preview(client, folder).json()
        endpoint = "/api/renames/" + plan["id"] + "/advance"
        result = client.post(endpoint).json()
        assert result["state"] == "paused"
        assert sum(r["done"] for r in result["rows"]) == 25
        # Simulate a process crash between filesystem rename and journal commit.
        journal = load(root, plan["id"])
        row = journal.rows[25]
        Path(folder / row.before).rename(folder / row.after)
        save(root, journal)
    with client_for(root) as client:
        result = client.post(endpoint).json()
        assert result["state"] == "complete"
        assert sum(r["done"] for r in result["rows"]) == 30
        assert sorted(p.read_bytes() for p in folder.iterdir()) == sorted(str(n).encode() for n in range(30))


def test_rename_input_and_authentication(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    with client_for(tmp_path / "data") as client:
        for prefix in (" ", "../bad", "bad:name", "bad\x00"):
            assert preview(client, folder, prefix).status_code == 422
        for path in ("relative", "\\\\server\\share", "missing\x00"):
            assert preview(client, path).status_code == 422
        assert preview(client, tmp_path / "data").status_code == 422
        assert preview(client, folder).json()["rows"] == []
        assert client.get("/api/renames/bad-id").status_code == 404
        assert client.post("/api/renames/preview", json={"folder": str(folder), "prefix": "X"},
                           headers={"Origin": "http://foreign.invalid"}).status_code == 403
        assert client.get("/api/renames/" + "a" * 32,
                          headers={"Authorization": "Bearer wrong"}).status_code == 401
