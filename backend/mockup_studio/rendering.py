import json
import math
import re
from threading import BoundedSemaphore, Lock
from typing import Annotated, Literal

import cv2
import numpy as np
from fastapi import APIRouter, Header, HTTPException, Request, Response
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from sqlalchemy import text

from .assets import encoded, file_path, load_image
from .contracts import DEFAULT_LAYOUT, LAYOUT_SCHEMA, WallInspection, layout_validator
from .wall import border, inspect_wall, project, rectangle

router = APIRouter()
render_lock = Lock()
render_slots = BoundedSemaphore(2)
FRAMES = {"black": "#262526", "oak": "#976940", "white": "#e7e3db"}
cv2.setNumThreads(1)


def quad_from(layout: dict) -> np.ndarray:
    corners = np.asarray([[point["x"], point["y"]] for point in layout["corners"]], dtype=np.float64)
    edges = np.roll(corners, -1, axis=0) - corners
    following = np.roll(edges, -1, axis=0)
    cross = edges[:, 0] * following[:, 1] - edges[:, 1] * following[:, 0]
    if not np.isfinite(corners).all() or (cross <= 0.000015).any():
        raise HTTPException(422, "Corners must form a convex shape in clockwise order.")
    return corners


def validated_layout(layout: dict) -> dict:
    fail = next(layout_validator.iter_errors(layout), None)
    if fail is not None:
        field = ".".join(map(str, fail.path)) or "layout"
        raise HTTPException(422, f"Check the {field} values.")
    quad_from(layout)
    if layout["calibration"] and not all(math.isfinite(n) for n in layout["calibration"].values()):
        raise HTTPException(422, "Enter valid calibration dimensions.")
    if wall := layout.get("wall"):
        try:
            json.dumps(wall, allow_nan=False)
        except ValueError as exc:
            raise HTTPException(422, "Enter finite measurements.") from exc
        quad_from(wall)
        for kind in ("slots", "obstacles", "splitGroups"):
            if len({item["id"] for item in wall[kind]}) != len(wall[kind]):
                raise HTTPException(422, "Wall item identifiers must be unique within each list.")
    return layout


def fitted_artwork(art: Image.Image, size: tuple[int, int], fit: str) -> Image.Image:
    if fit == "cover":
        return ImageOps.fit(art, size, Image.Resampling.LANCZOS)
    contained = ImageOps.contain(art, size, Image.Resampling.LANCZOS)
    aperture = Image.new("RGBA", size, "#f6f2e9")
    aperture.alpha_composite(contained, tuple((n - a) // 2 for n, a in zip(size, contained.size)))
    return aperture


def poster_surface(art: Image.Image, layout: dict, dest: np.ndarray) -> Image.Image:
    edges = np.linalg.norm(np.roll(dest, -1, axis=0) - dest, axis=1)
    width = max(edges[0], edges[2])
    height = max(edges[1], edges[3])
    if calibration := layout["calibration"]:
        width = height * calibration["widthMm"] / calibration["heightMm"]
    scale = min(1.7, 3500 / max(width, height))
    size = max(8, round(width * scale)), max(8, round(height * scale))
    frame = layout["frame"]
    margin = max(1, round(min(size) * 0.045)) if frame != "none" else 0
    aperture = size[0] - 2 * margin, size[1] - 2 * margin
    poster = fitted_artwork(art, aperture, layout["fit"])
    if not margin:
        return poster
    surface = Image.new("RGBA", size, FRAMES[frame])
    surface.alpha_composite(poster, (margin, margin))
    return surface


def compose(background: Image.Image, art: Image.Image, layout: dict) -> Image.Image:
    destination = quad_from(layout) * (np.asarray(background.size) - 1)
    surface = poster_surface(art, layout, destination)
    return composite_surface(background, surface, destination, layout.get("layers", {}).get("shadow", False))


def composite_surface(background: Image.Image, surface: Image.Image, destination: np.ndarray,
                      shadow: bool = False) -> Image.Image:
    origin = np.maximum(0, np.floor(destination.min(axis=0)).astype(int) - 2)
    end = np.minimum(background.size, np.ceil(destination.max(axis=0)).astype(int) + 3)
    extent = tuple(map(int, end - origin))
    width, height = surface.size
    source = np.float32([[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]])
    matrix = cv2.getPerspectiveTransform(source, (destination - origin).astype(np.float32))
    if not np.isfinite(matrix).all() or abs(float(np.linalg.det(matrix))) < 1e-10:
        raise HTTPException(422, "Spread the corner points farther apart.")
    # Warp premultiplied colors so partially transparent edges keep their color.
    warped = cv2.warpPerspective(np.asarray(surface.convert("RGBa")), matrix, extent,
                                 flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    layer = Image.fromarray(warped, mode="RGBa").convert("RGBA")
    if shadow:
        offset = max(1, round(min(background.size) * .004))
        alpha = Image.new("L", background.size)
        ImageDraw.Draw(alpha).polygon([tuple(p) for p in destination + [offset, 2*offset]], fill=92)
        shade = Image.new("RGBA", background.size)
        shade.putalpha(alpha.filter(ImageFilter.GaussianBlur(offset)))
        background.alpha_composite(shade)
    background.alpha_composite(layer, tuple(map(int, origin)))
    return background


def load_source(request: Request, asset_id: str) -> Image.Image:
    path = file_path(request.app.state.data_root, asset_id, "originals")
    if not path.is_file():
        raise HTTPException(404, "A layout source is missing. Choose it again from Assets.")
    return load_image(path)[0]


def artwork_region(art: Image.Image, size: tuple[int, int], ratio: float, fit: str,
                   split: tuple[float, float, float] | None) -> Image.Image:
    if fit == "contain" and split is None:
        source_ratio = art.width / art.height
        fitted_size = (max(1, round(size[0] * min(1, source_ratio / ratio))),
                       max(1, round(size[1] * min(1, ratio / source_ratio))))
        aperture = Image.new("RGBA", size, "#f6f2e9")
        aperture.alpha_composite(art.resize(fitted_size, Image.Resampling.LANCZOS),
                                 tuple((n - a) // 2 for n, a in zip(size, fitted_size)))
        return aperture
    start, stop, ratio = split or (0, 1, ratio)
    width = min(art.width, art.height * ratio)
    height = min(art.height, art.width / ratio)
    x, y = (art.width - width) / 2, (art.height - height) / 2
    return art.transform(size, Image.Transform.EXTENT, (x + start * width, y, x + stop * width, y + height),
                         Image.Resampling.BICUBIC)


def wall_surface(art: Image.Image, slot: dict, dest: np.ndarray, split: tuple | None) -> Image.Image:
    margin = border(slot)
    width, height = slot["artworkWidthMm"], slot["artworkHeightMm"]
    outer_size = np.array([width + 2 * margin, height + 2 * margin])
    edges = np.linalg.norm(np.roll(dest, -1, axis=0) - dest, axis=1)
    scale = min(3500 / max(outer_size), 1.7 * max(max(edges[0], edges[2]) / outer_size[0],
                                                  max(edges[1], edges[3]) / outer_size[1]))
    size = tuple(max(8, round(n * scale)) for n in outer_size)
    insets = tuple(min((n - 1) // 2, max(1, round(n * margin / mm))) if margin else 0
                   for n, mm in zip(size, outer_size))
    aperture = tuple(n - 2 * inset for n, inset in zip(size, insets))
    poster = artwork_region(art, aperture, width / height, slot["fit"], split)
    if not margin:
        return poster
    surface = Image.new("RGBA", size, FRAMES[slot["frame"]])
    surface.alpha_composite(poster, insets)
    return surface


def render_wall(request: Request, background: Image.Image, wall: dict, preview: bool, shadow: bool = False) -> None:
    if not preview and not wall["slots"]:
        raise HTTPException(422, "Add a slot before exporting.")
    if min(background.size) <= 1:
        raise HTTPException(422, "Choose a room image at least two pixels wide and high.")
    inspection, assignments, crops = inspect_wall(wall)
    if inspection["issues"]:
        if preview:
            return  # Keep the room and editing guides available while fixing geometry.
        raise HTTPException(422, inspection["issues"][0])
    if not preview and inspection["missing"]:
        raise HTTPException(422, f'Choose artwork for {inspection["missing"][0]}.')
    last_id, art = None, None
    for slot in wall["slots"]:  # Back to front, including explicitly allowed overlaps.
        art_id = assignments[slot["id"]]
        if art_id is None:
            continue
        if art_id != last_id:
            art = load_source(request, art_id)
            last_id = art_id
        dest = project(wall, rectangle(slot)) * (np.asarray(background.size) - 1)
        composite_surface(background, wall_surface(art, slot, dest, crops.get(slot["id"])), dest, shadow)


def render(request: Request, layout: dict, preview: bool, preview_size: int = 1440,
           background_image: Image.Image | None = None, long_edge: int = 0) -> Image.Image:
    if not layout["backgroundId"]:
        raise HTTPException(422, "Choose a room background first.")
    background = background_image if background_image is not None else load_source(request, layout["backgroundId"])
    original_size = background.size
    if preview:
        background.thumbnail((preview_size, preview_size), Image.Resampling.LANCZOS)
    elif long_edge and long_edge != max(background.size):
        scale = long_edge / max(background.size)
        background = background.resize(tuple(max(1, round(n * scale)) for n in background.size),
                                       Image.Resampling.LANCZOS)
    layers = layout.get("layers", {})
    base = background.copy() if layers.get("mask") else None
    if wall := layout.get("wall"):
        render_wall(request, background, wall, preview, layers.get("shadow", False))
    elif layout["artworkId"]:
        compose(background, load_source(request, layout["artworkId"]), layout)
    for key in ("overlay", "mask"):
        if asset := layers.get(key):
            layer = load_source(request, asset)
            if layer.size != original_size:
                raise HTTPException(422, "Finishing layers must match the room image dimensions.")
            if layer.size != background.size:
                layer = layer.resize(background.size, Image.Resampling.LANCZOS)
            if key == "mask":
                background.paste(base, mask=layer.convert("L"))
            else:
                opacity = layers.get("opacity", 20) / 100
                layer.putalpha(layer.getchannel("A").point([round(value * opacity) for value in range(256)]))
                background.alpha_composite(layer)
    return background


LAYOUT_BODY = {"requestBody": {"required": True, "content": {"application/json": {"schema": LAYOUT_SCHEMA}}}}
TEMPLATE_HEADER = "X-Mockup-Template-Revision"
TEMPLATE_REF = re.compile(r"([a-f0-9]{32}):([1-9][0-9]{0,9})")


@router.post("/api/layout/check", openapi_extra=LAYOUT_BODY, response_model=WallInspection)
def check_layout(layout: dict) -> dict:
    validated_layout(layout)
    if not layout.get("wall"):
        raise HTTPException(422, "Choose a wall layout first.")
    return inspect_wall(layout["wall"])[0]


@router.get("/api/draft")
def load_draft(request: Request, response: Response) -> dict:
    with request.app.state.engine.connect() as connection:
        draft = connection.execute(text("SELECT body, template_ref FROM drafts WHERE id=1")).mappings().first()
    if draft is None:
        return DEFAULT_LAYOUT
    if draft["template_ref"]:
        response.headers[TEMPLATE_HEADER] = draft["template_ref"]
    return json.loads(draft["body"])


@router.put("/api/draft", openapi_extra=LAYOUT_BODY)
def save_draft(request: Request, layout: dict,
               template_ref: Annotated[str | None, Header(alias=TEMPLATE_HEADER, max_length=43)] = None) -> dict:
    validated_layout(layout)
    with request.app.state.engine.begin() as connection:
        if template_ref is not None:
            match = TEMPLATE_REF.fullmatch(template_ref)
            if match is None or connection.execute(text(
                "SELECT 1 FROM template_revisions WHERE template_id=:id AND revision=:rev"
            ), {"id": match[1], "rev": int(match[2])}).scalar() is None:
                raise HTTPException(422, "The draft's template revision could not be found.")
        connection.execute(text(
            "INSERT INTO drafts (id, body, template_ref) VALUES (1, :body, :ref) "
            "ON CONFLICT(id) DO UPDATE SET body=excluded.body, template_ref=excluded.template_ref"
        ), {"body": json.dumps(layout, separators=(",", ":")), "ref": template_ref})
    return layout


@router.post("/api/render", openapi_extra=LAYOUT_BODY, response_model=None)
def render_file(request: Request, layout: dict,
                format: Literal["png", "jpeg", "webp"] = "png", preview: bool = False):
    validated_layout(layout)
    if not preview and not layout.get("wall") and not layout["artworkId"]:
        raise HTTPException(422, "Choose artwork before exporting.")
    if not render_slots.acquire(blocking=False):
        raise HTTPException(429, "Another mockup is rendering. Try again in a moment.")
    try:
        with render_lock:
            data = encoded(render(request, layout, preview), format.upper())
    finally:
        render_slots.release()
    extension = "jpg" if format == "jpeg" else format
    headers = {} if preview else {"Content-Disposition": f'attachment; filename="mockup.{extension}"'}
    return Response(data, media_type=f"image/{format}", headers=headers)
