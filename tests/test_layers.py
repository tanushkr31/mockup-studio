import io

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT
from PIL import Image, ImageDraw


def test_foreground_restores_room_after_overlay_and_survives_package(tmp_path):
    origin = "http://127.0.0.1:8765"
    headers = {"Authorization": "Bearer layers", "Origin": origin}
    with TestClient(create_app(tmp_path, "layers"), base_url=origin, headers=headers) as client:
        def upload(name, image):
            stream = io.BytesIO()
            image.save(stream, "PNG")
            response = client.post("/api/assets", content=stream.getvalue(), headers={"x-asset-name": name})
            return response.json()["id"]

        room = upload("room.png", Image.new("RGB", (180, 100), "#ffffff"))
        art = upload("art.png", Image.new("RGB", (32, 32), "#000000"))
        mask = Image.new("L", (180, 100))
        ImageDraw.Draw(mask).rectangle((0, 0, 89, 99), fill=255)
        layers = {"mask": upload("mask.png", mask), "shadow": True, "opacity": 100,
                  "overlay": upload("overlay.png", Image.new("RGBA", mask.size, "#ff0000"))}
        layout = {**DEFAULT_LAYOUT, "artworkId": art, "backgroundId": room, "layers": layers}
        result = client.post("/api/render", json=layout)
        result.raise_for_status()
        image = Image.open(io.BytesIO(result.content))
        assert image.getpixel((80, 40)) == (255, 255, 255, 255)
        assert image.getpixel((100, 40)) == (255, 0, 0, 255)
        saved = client.post("/api/templates", json={"layout": layout, "title": "Layers"}).json()
        uri = "/api/templates/" + saved["templateId"] + "/revisions/1"
        assert client.get(uri).json()["rendererMinVersion"] == 2
        package = client.get(uri + "/package").content
    with TestClient(create_app(tmp_path / "other", "layers"), base_url=origin, headers=headers) as client:
        client.post("/api/templates/import", content=package).raise_for_status()
        assert client.post("/api/render", json=layout).content == result.content
