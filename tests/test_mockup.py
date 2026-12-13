import hashlib
import io
from copy import deepcopy

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.assets import DEFAULT_ROOMS, file_path
from mockup_studio.contracts import DEFAULT_LAYOUT, REPO
from mockup_studio.rendering import compose
from PIL import Image, ImageDraw

ORIGIN = "http://127.0.0.1:8765"
AUTH = {"Authorization": "Bearer smoke-token", "Origin": ORIGIN}


def png(image):
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def test_default_rooms_are_preserved_and_not_duplicated(tmp_path):
    for _ in range(2):
        with TestClient(create_app(tmp_path, "smoke-token"),
                        base_url=ORIGIN, headers=AUTH) as client:
            rooms = client.get("/api/assets").json()
            assert {room["name"] for room in rooms} == set(DEFAULT_ROOMS)
            assert client.get("/api/assets").json() == rooms
            for room in rooms:
                source = (REPO / "fixtures" / "rooms" / room["name"]).read_bytes()
                assert room["id"] == hashlib.sha256(source).hexdigest()
                assert file_path(tmp_path, room["id"], "originals").read_bytes() == source
                assert client.get(f'/api/assets/{room["id"]}/thumbnail').status_code == 200


def test_import_draft_and_export(tmp_path, monkeypatch):
    art = png(Image.new("RGB", (40, 60), "#ba3548"))
    room = png(Image.new("RGB", (240, 160), "#dae4d2"))
    app = create_app(tmp_path, "smoke-token")
    with TestClient(app, base_url=ORIGIN, headers=AUTH) as client:
        def upload(content, name):
            return client.post("/api/assets", content=content, headers={"x-asset-name": name})

        assert upload(b"broken image", "bad.png").status_code == 422
        assert upload(art, "..%2Foutside.png").status_code == 400
        monkeypatch.setattr("mockup_studio.assets.MAX_BYTES", 1024)
        assert upload(b"\x00" * 1025, "large.png").status_code == 413
        background = upload(room, "room.png").json()
        poster = upload(art, "poster.png").json()
        assert upload(art, "duplicate.png").json()["id"] == poster["id"]
        assert len(client.get("/api/assets").json()) == 2 + len(DEFAULT_ROOMS)
        assert client.get(f'/api/assets/{poster["id"]}/thumbnail').headers["content-type"] == "image/webp"

        layout = {**DEFAULT_LAYOUT, "backgroundId": background["id"], "artworkId": poster["id"]}
        assert client.put("/api/draft", json=layout, headers={"Origin": "http://127.0.0.1:8888"}).status_code == 403
        assert client.put("/api/draft", json=layout).status_code == 200
        assert client.get("/api/draft").json() == layout
        a = client.post("/api/render", json=layout)
        b = client.post("/api/render", json=layout)
        assert a.status_code == 200, a.text if a.status_code != 200 else ""
        assert a.content == b.content and a.content != room
        assert client.post("/api/render?preview=true", json=layout).content == a.content
        assert client.post("/api/render?format=jpeg", json=layout).headers["content-type"] == "image/jpeg"
        assert client.post("/api/render?format=webp", json=layout).headers["content-type"] == "image/webp"
        invalid = deepcopy(layout)
        invalid["corners"][1], invalid["corners"][2] = invalid["corners"][2], invalid["corners"][1]
        assert client.post("/api/render", json=invalid).status_code == 422
        assert file_path(tmp_path, poster["id"], "originals").read_bytes() == art
        assert poster["id"] == hashlib.sha256(art).hexdigest()


def test_numbered_grid_fits_into_calibrated_corners():
    art = Image.new("RGBA", (40, 40), (255, 255, 255, 255))
    draw = ImageDraw.Draw(art)
    colors = ["#c22127", "#1f5cbd", "#20713d", "#e9b829"]
    for index, (x, y) in enumerate(((0, 0), (20, 0), (20, 20), (0, 20))):
        draw.rectangle((x, y, x + 19, y + 19), fill=colors[index])
        draw.text((x + 5, y + 5), str(index + 1), fill="white")
    layout = {**DEFAULT_LAYOUT, "frame": "none", "corners": [
        {"x": .2, "y": .2}, {"x": .8, "y": .2}, {"x": .8, "y": .8}, {"x": .2, "y": .8},
    ]}
    rendered = compose(Image.new("RGBA", (101, 101), "#373737"), art, layout)
    for (x, y), value in zip(((22, 22), (78, 22), (78, 78), (22, 78)), colors):
        assert rendered.getpixel((x, y)) == tuple(bytes.fromhex(value[1:])) + (255,)
    assert rendered.getpixel((19, 20)) == (55, 55, 55, 255)
    assert rendered.getpixel((20, 20)) == (194, 33, 39, 255)
