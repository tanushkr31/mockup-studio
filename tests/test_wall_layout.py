import io
from copy import deepcopy

import numpy as np
import pytest
from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.assets import file_path
from mockup_studio.contracts import DEFAULT_LAYOUT
from mockup_studio.wall import inspect_wall, project, rectangle
from PIL import Image, ImageDraw


def slot(index, x, y, width=297, height=420, **options):
    return {"id": f"slot-{index}", "label": f"Panel {index}", "xMm": x, "yMm": y,
            "artworkWidthMm": width, "artworkHeightMm": height, "rotationDeg": 0,
            "frame": "none", "borderMm": 12, "fit": "contain", "artworkId": None,
            "groupId": None, **options}


def wall(slots, width=1600, height=1000, **options):
    return {"widthMm": width, "heightMm": height, "calibrated": True,
            "corners": [{"x": 0, "y": 0}, {"x": 1, "y": 0}, {"x": 1, "y": 1}, {"x": 0, "y": 1}],
            "slots": slots, "minGapMm": 0, "allowOverlap": False, "obstacles": [], "splitGroups": [], **options}


def test_wall_geometry_clearance_rotation_and_calibration():
    row = [slot(i + 1, 100 + i * 327, 100) for i in range(3)]
    layout = wall(row, minGapMm=30)
    assert rectangle(row[-1])[:, 0].max() - rectangle(row[0])[:, 0].min() == 951
    assert not inspect_wall(layout)[0]["issues"]
    row[0]["frame"] = "oak"
    assert np.ptp(rectangle(row[0])[:, 0]) == 321
    assert "30 mm of clearance" in inspect_wall(layout)[0]["issues"][0]
    row[0]["rotationDeg"] = 35
    assert "overlap" in inspect_wall(layout)[0]["issues"][0]
    layout["allowOverlap"] = True
    assert not inspect_wall(layout)[0]["issues"]
    layout["obstacles"] = [{"id": "desk", "label": "Desk", "xMm": 180, "yMm": 200,
                            "widthMm": 50, "heightMm": 50}]
    assert "intersects Desk" in inspect_wall(layout)[0]["issues"][0]

    mixed = wall([slot(1, 0, 0, 148, 210), slot(2, 0, 240, 148, 210), slot(3, 178, 15),
                  slot(4, 505, 0, 148, 210), slot(5, 505, 240, 148, 210)],
                 width=653, height=450, minGapMm=30)
    mixed["corners"] = [{"x": .1, "y": .15}, {"x": .9, "y": .05},
                        {"x": .83, "y": .93}, {"x": .23, "y": .8}]
    assert not inspect_wall(mixed)[0]["issues"]
    np.testing.assert_allclose(project(mixed, np.array([[0, 0], [653, 0], [653, 450], [0, 450]])),
                               [[p["x"], p["y"]] for p in mixed["corners"]], atol=1e-7)
    mixed["slots"][0]["rotationDeg"] = 15
    assert "extends beyond the wall" in inspect_wall(mixed)[0]["issues"][0]
    custom = wall([slot(1, 10, 10, 609.6, 304.8)], width=800, height=400)
    assert not inspect_wall(custom)[0]["issues"]


def image_bytes(image):
    stream = io.BytesIO()
    image.save(stream, "PNG")
    return stream.getvalue()


@pytest.fixture
def studio(tmp_path):
    origin = "http://127.0.0.1:8765"
    with TestClient(create_app(tmp_path, "wall-token"), base_url=origin,
                    headers={"Authorization": "Bearer wall-token", "Origin": origin}) as client:
        yield client


def upload(client, data, name):
    response = client.post("/api/assets", content=data, headers={"x-asset-name": name})
    assert response.status_code == 200, response.text
    return response.json()["id"]


def test_split_policy_pixels_and_wall_draft_round_trip(studio, tmp_path):
    room = upload(studio, image_bytes(Image.new("RGB", (161, 61), "#252525")), "room.png")
    image = Image.new("RGB", (120, 20))
    draw = ImageDraw.Draw(image)
    colors = [(30 + index * 17, 70, 200) for index in range(12)]
    for index, color in enumerate(colors):
        draw.rectangle((10 * index, 0, 10 * index + 9, 19), fill=color)
        draw.text((10 * index + 1, 1), str(index), fill="white")
    data = image_bytes(image)
    art = upload(studio, data, "numbered-grid.png")
    panels = [slot(i + 1, x, 10, 30, 20, groupId="triptych") for i, x in enumerate([10, 55, 100])]
    physical = wall(list(reversed(panels)), width=160, height=60, minGapMm=15,
                    splitGroups=[{"id": "triptych", "artworkId": art, "gapPolicy": "skip-gaps"}])
    draft = {**DEFAULT_LAYOUT, "backgroundId": room, "wall": physical}
    assert studio.put("/api/draft", json=draft).status_code == 200
    assert studio.get("/api/draft").json() == draft
    assert not studio.post("/api/layout/check", json=draft).json()["issues"]

    for policy, expected in [("skip-gaps", [0, 5, 11]), ("no-image-loss", [1, 5, 9])]:
        physical["splitGroups"][0]["gapPolicy"] = policy
        export = studio.post("/api/render", json=draft)
        assert export.status_code == 200, export.text
        assert studio.post("/api/render?preview=true", json=draft).content == export.content
        assert studio.post("/api/render", json=draft).content == export.content
        rendered = Image.open(io.BytesIO(export.content))
        for x, index in zip([12, 65, 122], expected):
            assert rendered.getpixel((x, 25))[:3] == colors[index]
        assert rendered.getpixel((48, 25))[:3] == (37, 37, 37)

    invalid = deepcopy(draft)
    invalid["wall"]["corners"][1], invalid["wall"]["corners"][2] = (
        invalid["wall"]["corners"][2], invalid["wall"]["corners"][1])
    assert studio.put("/api/draft", json=invalid).status_code == 422
    physical["slots"][0]["rotationDeg"] = 20
    assert studio.post("/api/render", json=draft).status_code == 422
    assert studio.post("/api/render?preview=true", json=draft).status_code == 200
    assert file_path(tmp_path, art, "originals").read_bytes() == data


def test_independent_mapping_and_explicit_layer_order(studio):
    room = upload(studio, image_bytes(Image.new("RGB", (101, 101), "black")), "room.png")
    red = upload(studio, image_bytes(Image.new("RGB", (20, 20), "red")), "red.png")
    blue = upload(studio, image_bytes(Image.new("RGB", (20, 20), "blue")), "blue.png")
    physical = wall([slot(1, 10, 10, 40, 40, artworkId=red), slot(2, 30, 20, 40, 40, artworkId=blue)],
                    width=100, height=100)
    draft = {**DEFAULT_LAYOUT, "backgroundId": room, "wall": physical}
    assert studio.post("/api/render", json=draft).status_code == 422
    physical["allowOverlap"] = True
    for color in [(0, 0, 255), (255, 0, 0)]:
        response = studio.post("/api/render", json=draft)
        assert response.status_code == 200, response.text
        image = Image.open(io.BytesIO(response.content))
        assert image.getpixel((40, 30))[:3] == color
        assert image.getpixel((20, 20))[:3] == (255, 0, 0)
        assert image.getpixel((60, 25))[:3] == (0, 0, 255)
        physical["slots"].reverse()


def test_empty_wall_saves_and_previews_but_cannot_export(studio):
    room = upload(studio, image_bytes(Image.new("RGB", (101, 101), "black")), "room.png")
    artwork = upload(studio, image_bytes(Image.new("RGB", (20, 20), "red")), "poster.png")
    physical = wall([], width=100, height=100, calibrated=True)
    draft = {**DEFAULT_LAYOUT, "backgroundId": room, "artworkId": artwork, "wall": physical}

    assert studio.put("/api/draft", json=draft).status_code == 200
    assert studio.get("/api/draft").json() == draft
    inspection = studio.post("/api/layout/check", json=draft)
    assert inspection.json() == {"slots": [], "obstacles": [], "issues": [], "missing": []}
    preview = studio.post("/api/render?preview=true", json=draft)
    assert preview.status_code == 200
    assert Image.open(io.BytesIO(preview.content)).getpixel((50, 42))[:3] == (0, 0, 0)
    assert studio.post("/api/render", json=draft).status_code == 422
