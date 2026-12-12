import json
from pathlib import Path
from typing import Literal

from jsonschema import Draft7Validator
from pydantic import BaseModel

REPO = Path(__file__).resolve().parents[2]
LAYOUT_SCHEMA = json.loads((REPO / "schemas/layout.schema.json").read_text(encoding="utf-8"))
layout_validator = Draft7Validator(LAYOUT_SCHEMA)

DEFAULT_LAYOUT = {
    "schemaVersion": 1,
    "backgroundId": None,
    "artworkId": None,
    "corners": [
        {"x": 0.407, "y": 0.205},
        {"x": 0.605, "y": 0.205},
        {"x": 0.605, "y": 0.651},
        {"x": 0.407, "y": 0.651},
    ],
    "fit": "contain",
    "frame": "black",
    "calibration": None,
}


class Health(BaseModel):
    status: Literal["ok"]


class Readiness(BaseModel):
    core: Literal["ready"]
    inference: Literal["not_configured"]
    diagnosticsAvailable: bool


class Asset(BaseModel):
    schemaVersion: Literal[1] = 1
    id: str
    name: str
    width: int
    height: int
    format: Literal["PNG", "JPEG", "WEBP"]
    bytes: int


class WallGuide(BaseModel):
    id: str
    points: list[tuple[float, float]]


class WallInspection(BaseModel):
    slots: list[WallGuide]
    obstacles: list[WallGuide]
    issues: list[str]
    missing: list[str]
