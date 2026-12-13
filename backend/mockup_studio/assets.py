import hashlib
import io
import os
import re
import shutil
from contextlib import suppress
from errno import ENOSPC
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import unquote

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse
from PIL import Image, ImageCms, ImageOps, UnidentifiedImageError
from sqlalchemy import text
from sqlalchemy.engine import Connection
from starlette.concurrency import run_in_threadpool
from starlette.requests import ClientDisconnect

from .contracts import REPO, Asset

router = APIRouter()
MAX_PIXELS = 48_000_000
MAX_EDGE = 10_000
FORMATS = {"PNG", "JPEG", "WEBP"}
HEX_ID = re.compile(r"[0-9a-f]{64}\Z")
SAMPLE = ("sample-room.png", "sample-poster.png")
DEFAULT_ROOMS = (
    "Scandinavian Living Room Frame Mockup.png",
    "Corralejo Travel Poster Size Comparison.png",
    "Scandinavian Wall Frame Mockup.png",
    "Warm Scandinavian Living Room with Corralejo Poster.png",
)
SRGB = ImageCms.createProfile("sRGB")


def safe_name(name: str) -> str:
    if not name or len(name) > 220 or re.search(r'[<>:"/\\|?*\x00-\x1f]', name):
        raise HTTPException(400, "Choose an image file with a valid filename.")
    if name in {".", ".."}:
        raise HTTPException(400, "Choose an image file with a valid filename.")
    return name


def load_image(path: Path) -> tuple[Image.Image, str]:
    try:
        with Image.open(path, formats=list(FORMATS)) as source:
            kind = source.format
            if source.width * source.height > MAX_PIXELS or max(source.size) > MAX_EDGE:
                raise HTTPException(413, f"This image is {source.width:,} × {source.height:,} px. "
                                    f"Choose an image up to {MAX_PIXELS // 1_000_000} megapixels "
                                    f"and {MAX_EDGE:,} px per edge.")
            if getattr(source, "n_frames", 1) != 1:
                raise HTTPException(422, "Choose a still image.")
            image = ImageOps.exif_transpose(source)
            if profile := image.info.get("icc_profile"):
                try:
                    alpha = image.convert("RGBA").getchannel("A")
                    mode = image.mode if image.mode in {"RGB", "CMYK", "L", "LAB"} else "RGB"
                    image = ImageCms.profileToProfile(
                        image.convert(mode), io.BytesIO(profile), SRGB, outputMode="RGB",
                    )
                    image.putalpha(alpha)
                except (ImageCms.PyCMSError, OSError, ValueError):
                    pass
            return image.convert("RGBA"), str(kind)
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise HTTPException(422, "The file is not a readable PNG, JPEG or WebP image.") from None


def file_path(root: Path, asset_id: str, kind: str) -> Path:
    if not HEX_ID.fullmatch(asset_id):
        raise HTTPException(404, "Asset not found.")
    assets = root.resolve() / "assets"
    folder = assets / kind
    path = folder / asset_id
    if assets.resolve() != assets or folder.resolve() != folder or path.resolve() != path:
        raise HTTPException(403, "The asset location is outside the approved data folder.")
    return path


def atomic_bytes(path: Path, data: bytes, *, replace: bool = True) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        name = temporary.name
    try:
        with open(name, "wb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        if replace:
            os.replace(name, path)
        else:
            with suppress(FileExistsError):
                if os.name == "nt":
                    os.rename(name, path)  # Windows rename fails if the destination exists.
                else:
                    os.link(name, path)
    finally:
        with suppress(FileNotFoundError):
            os.unlink(name)


def encoded(image: Image.Image, kind: str = "PNG") -> bytes:
    buffer = io.BytesIO()
    if kind == "JPEG":
        background = Image.new("RGB", image.size, "white")
        background.paste(image, mask=image.getchannel("A"))
        background.save(buffer, format=kind, quality=94, subsampling=0)
    elif kind == "WEBP":
        image.save(buffer, format=kind, lossless=True, method=3)
    else:
        image.save(buffer, format=kind)
    return buffer.getvalue()


def atomic_copy(path: Path, source: Path) -> None:
    """Publish an original without buffering its encoded file in memory."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        name = temporary.name
    try:
        with source.open("rb") as incoming, open(name, "wb") as outgoing:
            shutil.copyfileobj(incoming, outgoing, length=1024 * 1024)
            outgoing.flush()
            os.fsync(outgoing.fileno())
        with suppress(FileExistsError):
            if os.name == "nt":
                os.rename(name, path)
            else:
                os.link(name, path)
    finally:
        with suppress(FileNotFoundError):
            os.unlink(name)


def import_image(request: Request, path: Path, asset_id: str, name: str, size: int) -> Asset:
    root = request.app.state.data_root
    engine = request.app.state.engine
    with engine.connect() as connection:
        prior = connection.execute(text("SELECT * FROM assets WHERE id=:id"), {"id": asset_id}).mappings().first()
    original = file_path(root, asset_id, "originals")
    thumbnail = file_path(root, asset_id, "thumbnails")
    if prior and original.is_file() and thumbnail.is_file():
        return Asset.model_validate(prior)

    asset, preview = prepare_image(path, asset_id, name, size)
    with engine.begin() as connection:
        store_image(root, connection, path, asset, preview)
        return Asset.model_validate(connection.execute(text(
            "SELECT * FROM assets WHERE id=:id"
        ), {"id": asset_id}).mappings().one())


def prepare_image(path: Path, asset_id: str, name: str, size: int) -> tuple[Asset, bytes]:
    image, kind = load_image(path)
    width, height = image.size
    image.thumbnail((320, 320), Image.Resampling.LANCZOS)
    return Asset(id=asset_id, name=name, width=width, height=height, format=kind, bytes=size), encoded(image, "WEBP")


def store_image(root: Path, connection: Connection, path: Path, asset: Asset, preview: bytes) -> None:
    original = file_path(root, asset.id, "originals")
    if not original.is_file():
        atomic_copy(original, path)
    thumbnail = file_path(root, asset.id, "thumbnails")
    if not thumbnail.is_file():
        atomic_bytes(thumbnail, preview, replace=False)
    connection.execute(text(
        "INSERT OR IGNORE INTO assets (id,name,width,height,format,bytes) "
        "VALUES (:id,:name,:width,:height,:format,:bytes)"
    ), asset.model_dump(exclude={"schemaVersion"}))


@router.post("/api/assets", response_model=Asset)
async def upload(request: Request) -> Asset:
    name = safe_name(unquote(request.headers.get("x-asset-name", "")))
    hashed = hashlib.sha256()
    size = 0
    try:
        with NamedTemporaryFile(delete=False) as temporary:
            path = Path(temporary.name)
            async for chunk in request.stream():
                size += len(chunk)
                hashed.update(chunk)
                temporary.write(chunk)
        if size == 0:
            raise HTTPException(422, "The image file is empty.")
        return await run_in_threadpool(import_image, request, path, hashed.hexdigest(), name, size)
    except ClientDisconnect:
        raise HTTPException(499, "Import cancelled.") from None
    except OSError as exc:
        if exc.errno == ENOSPC:
            raise HTTPException(507, "Not enough disk space to import this image. "
                                "Free space on the temporary and Studio data drives, then retry.") from None
        raise
    finally:
        if "path" in locals():
            path.unlink(missing_ok=True)


@router.get("/api/assets")
def assets(request: Request) -> list[Asset]:
    for name in DEFAULT_ROOMS:
        path = REPO / "fixtures" / "rooms" / name
        data = path.read_bytes()
        import_image(request, path, hashlib.sha256(data).hexdigest(), name, len(data))
    with request.app.state.engine.connect() as connection:
        rows = connection.execute(text("SELECT * FROM assets ORDER BY created_at DESC, name")).mappings()
        return [Asset.model_validate(row) for row in rows]


@router.post("/api/sample")
def sample(request: Request) -> list[Asset]:
    result = []
    for name in SAMPLE:
        path = REPO / "fixtures" / name
        data = path.read_bytes()
        result.append(import_image(request, path, hashlib.sha256(data).hexdigest(), name, len(data)))
    return result


@router.get("/api/assets/{asset_id}/thumbnail", response_model=None)
def thumbnail(request: Request, asset_id: str):
    path = file_path(request.app.state.data_root, asset_id, "thumbnails")
    if not path.is_file():
        raise HTTPException(404, "Asset thumbnail not found.")
    return FileResponse(path, media_type="image/webp")
