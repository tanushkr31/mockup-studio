import hashlib
import io
import json
from contextlib import ExitStack, contextmanager
from copy import deepcopy
from pathlib import Path
from stat import S_IFMT, S_IFREG
from struct import Struct
from tempfile import NamedTemporaryFile, TemporaryDirectory, TemporaryFile
from threading import BoundedSemaphore
from typing import Annotated, Literal
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZIP_STORED, BadZipFile, ZipFile
from zlib import error as ZlibError

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi import Path as RoutePath
from fastapi.exceptions import RequestValidationError
from fastapi.responses import StreamingResponse
from jsonschema import Draft7Validator
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationError
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool
from starlette.requests import ClientDisconnect

from .assets import MAX_BYTES, encoded, file_path, prepare_image, safe_name, store_image
from .contracts import LAYOUT_SCHEMA, REPO, Asset
from .rendering import render, render_lock, render_slots, validated_layout
from .wall import inspect_wall

router = APIRouter(prefix="/api/templates")
MAX_PACKAGE = 128 * 1024 * 1024
MAX_MANIFEST = 128 * 1024
MAX_PREVIEW = 512 * 1024
CHUNK = 256 * 1024
MAX_ENTRIES = 29  # Manifest, thumbnail, room, up to 24 artworks and two finishing layers.
ZIP_END = Struct("<4s4H2LH")
package_slots = BoundedSemaphore(2)
template_schema = json.loads((REPO / "schemas/template.schema.json").read_text(encoding="utf-8"))
template_schema["properties"]["layout"] = LAYOUT_SCHEMA
manifest_validator = Draft7Validator(template_schema)
Format = Literal["png", "jpeg", "webp"]
Tag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=32)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
TemplateId = Annotated[str, RoutePath(pattern="^[0-9a-f]{32}$")]
Revision = Annotated[int, RoutePath(ge=1, le=2147483647)]


class TemplateMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title
    tags: list[Tag] = Field(default_factory=list, max_length=12)
    sourceNotes: str = Field(default="", max_length=2000)
    exportFormat: Format = "png"


class SaveTemplate(TemplateMetadata):
    layout: dict


class TemplateSummary(TemplateMetadata):
    templateId: str
    revision: int
    createdAt: str


class TemplatePage(BaseModel):
    items: list[TemplateSummary]
    hasMore: bool


save_schema = SaveTemplate.model_json_schema()
save_schema["properties"]["layout"] = LAYOUT_SCHEMA
SAVE_BODY = {"requestBody": {"required": True, "content": {"application/json": {"schema": save_schema}}}}


async def template_payload(request: Request) -> SaveTemplate:
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_MANIFEST:
            raise HTTPException(413, "The template details exceed the supported size.")
        data.extend(chunk)
    try:
        return SaveTemplate.model_validate_json(data)
    except ValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc


TemplatePayload = Annotated[SaveTemplate, Depends(template_payload)]


def snapshot(layout: dict) -> dict:
    layout = deepcopy(validated_layout(layout))
    if not layout["backgroundId"]:
        raise HTTPException(422, "Choose a room before saving a template.")
    if wall := layout.get("wall"):
        issues = inspect_wall(wall)[0]["issues"]
        if issues:
            raise HTTPException(422, issues[0])
        layout["artworkId"] = None
        for slot in wall["slots"]:
            if slot["groupId"]:
                slot["artworkId"] = None
    return layout


def referenced_assets(layout: dict) -> set[str]:
    if wall := layout.get("wall"):
        artwork = [item["artworkId"] for item in wall["slots"] + wall["splitGroups"]]
    else:
        artwork = [layout["artworkId"]]
    layers = layout.get("layers", {})
    return {item for item in [layout["backgroundId"], *artwork, layers.get("mask"), layers.get("overlay")] if item}


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def source_path(root: Path, asset: dict) -> Path:
    source = file_path(root, asset["id"], "originals")
    if not source.is_file():
        raise HTTPException(404, "A template source is missing. Restore its original image.")
    with source.open("rb") as stream:
        if source.stat().st_size != asset["bytes"] or hashlib.file_digest(stream, "sha256").hexdigest() != asset["id"]:
            raise HTTPException(422, "A template source does not match its recorded hash.")
    return source


def summary(manifest: dict, created_at: str) -> TemplateSummary:
    keys = ("templateId", "revision", "title", "tags", "sourceNotes", "exportFormat")
    return TemplateSummary(**{key: manifest[key] for key in keys}, createdAt=created_at)


def revision_row(request: Request, template_id: str, revision: int):
    with request.app.state.engine.connect() as connection:
        row = connection.execute(text("SELECT manifest, thumbnail, created_at FROM template_revisions "
                                      "WHERE template_id=:id AND revision=:rev"),
                                 {"id": template_id, "rev": revision}).mappings().first()
    if row is None:
        raise HTTPException(404, "Template revision not found.")
    return row


def insert_revision(connection, manifest: dict, thumbnail: bytes, template_id: str | None) -> TemplateSummary:
    revision = 1
    if template_id is not None:
        latest = connection.execute(text("SELECT max(revision) FROM template_revisions WHERE template_id=:id"),
                                    {"id": template_id}).scalar()
        if latest is None:
            raise HTTPException(404, "Template not found. Save it as a new template.")
        revision = latest + 1
    template_id = template_id or uuid4().hex
    manifest = {**manifest, "templateId": template_id, "revision": revision}
    params = {"id": template_id, "rev": revision}
    created_at = connection.execute(text(
        "INSERT INTO template_revisions (template_id, revision, manifest, thumbnail) "
        "VALUES (:id, :rev, :manifest, :thumbnail) RETURNING created_at"
    ), {**params, "manifest": json.dumps(manifest, ensure_ascii=False, separators=(",", ":")),
        "thumbnail": thumbnail}).scalar_one()
    connection.execute(text("INSERT INTO template_assets (template_id, revision, asset_id) VALUES (:id, :rev, :asset)"),
                       [{**params, "asset": asset["id"]} for asset in manifest["assets"]])
    return summary(manifest, created_at)


def save_revision(request: Request, payload: SaveTemplate, template_id: str | None = None) -> TemplateSummary:
    layout = snapshot(payload.layout)
    engine = request.app.state.engine
    pinned = []
    with engine.connect() as connection:
        for asset_id in sorted(referenced_assets(layout)):
            row = connection.execute(text("SELECT * FROM assets WHERE id=:id"), {"id": asset_id}).mappings().first()
            if row is None:
                raise HTTPException(422, "Choose the missing artwork or room from Assets.")
            asset = Asset.model_validate(row).model_dump(exclude={"schemaVersion"})
            source_path(request.app.state.data_root, asset)
            pinned.append(asset)
    if sum(asset["bytes"] for asset in pinned) > MAX_PACKAGE - MAX_MANIFEST - MAX_PREVIEW - CHUNK:
        raise HTTPException(413, "Template sources exceed the 128 MiB package limit.")
    if not render_slots.acquire(blocking=False):
        raise HTTPException(429, "Another mockup is rendering. Try saving in a moment.")
    try:
        with render_lock:
            thumbnail = encoded(render(request, layout, True, 320), "WEBP")
    finally:
        render_slots.release()
    metadata = payload.model_dump(exclude={"layout"})
    tags = {}
    for tag in payload.tags:
        tags.setdefault(tag.casefold(), tag)
    metadata["tags"] = list(tags.values())
    manifest = {**metadata, "schemaVersion": 1, "rendererMinVersion": 2 if layout.get("layers") else 1, "layout": layout,
                "backgroundId": layout["backgroundId"], "assets": pinned,
                "preview": {"sha256": digest(thumbnail), "bytes": len(thumbnail)}}
    with engine.begin() as connection:
        connection.exec_driver_sql("BEGIN IMMEDIATE")
        return insert_revision(connection, manifest, thumbnail, template_id)


@router.get("")
def list_templates(request: Request, q: Annotated[str, Query(max_length=100)] = "",
                   offset: Annotated[int, Query(ge=0, le=2147483647)] = 0) -> TemplatePage:
    with request.app.state.engine.connect() as connection:
        rows = connection.execute(text("""
            SELECT r.manifest, r.created_at FROM template_revisions r
            JOIN (SELECT template_id, max(revision) AS latest FROM template_revisions GROUP BY template_id) h
              ON r.template_id=h.template_id AND r.revision=h.latest
            WHERE instr(studio_fold(json_extract(r.manifest, '$.title')), :q) > 0
               OR EXISTS (SELECT 1 FROM json_each(r.manifest, '$.tags') WHERE instr(studio_fold(value), :q) > 0)
            ORDER BY r.created_at DESC, r.template_id
            LIMIT 25 OFFSET :offset
        """), {"q": q.strip().casefold(), "offset": offset}).mappings().all()
    return TemplatePage(items=[summary(json.loads(row["manifest"]), row["created_at"]) for row in rows[:24]],
                        hasMore=len(rows) > 24)


@router.post("", status_code=201, openapi_extra=SAVE_BODY)
def create_template(request: Request, payload: TemplatePayload) -> TemplateSummary:
    return save_revision(request, payload)


@router.get("/{template_id}/revisions")
def revisions(request: Request, template_id: TemplateId) -> list[TemplateSummary]:
    with request.app.state.engine.connect() as connection:
        rows = connection.execute(text("SELECT manifest, created_at FROM template_revisions "
                                      "WHERE template_id=:id ORDER BY revision DESC"),
                                 {"id": template_id}).mappings().all()
    if not rows:
        raise HTTPException(404, "Template not found.")
    return [summary(json.loads(row["manifest"]), row["created_at"]) for row in rows]


@router.post("/{template_id}/revisions", status_code=201, openapi_extra=SAVE_BODY)
def append_revision(request: Request, template_id: TemplateId, payload: TemplatePayload) -> TemplateSummary:
    return save_revision(request, payload, template_id)


@router.get("/{template_id}/revisions/{revision}")
def get_template(request: Request, template_id: TemplateId, revision: Revision) -> dict:
    return json.loads(revision_row(request, template_id, revision)["manifest"])


@router.get("/{template_id}/revisions/{revision}/thumbnail", response_model=None)
def get_thumbnail(request: Request, template_id: TemplateId, revision: Revision):
    return Response(revision_row(request, template_id, revision)["thumbnail"], media_type="image/webp")


@router.post("/{template_id}/revisions/{revision}/duplicate", status_code=201)
def duplicate_template(request: Request, template_id: TemplateId, revision: Revision) -> TemplateSummary:
    row = revision_row(request, template_id, revision)
    manifest = json.loads(row["manifest"])
    manifest["title"] = manifest["title"][:93].rstrip() + " (copy)"
    with request.app.state.engine.begin() as connection:
        return insert_revision(connection, manifest, row["thumbnail"], None)


@contextmanager
def package_slot():
    if not package_slots.acquire(blocking=False):
        raise HTTPException(429, "Other template packages are being processed. Try again in a moment.")
    try:
        yield
    finally:
        package_slots.release()


@router.get("/{template_id}/revisions/{revision}/package", response_model=None)
def export_package(request: Request, template_id: TemplateId, revision: Revision):
    row = revision_row(request, template_id, revision)
    manifest = json.loads(row["manifest"])
    with ExitStack() as resources:
        output = resources.enter_context(TemporaryFile())
        with package_slot(), ZipFile(output, "w", compression=ZIP_STORED) as archive:
            archive.writestr("manifest.json", row["manifest"].encode("utf-8"))
            archive.writestr("preview.webp", row["thumbnail"])
            for asset in manifest["assets"]:
                path = source_path(request.app.state.data_root, asset)
                archive.write(path, "assets/" + asset["id"])
        size = output.tell()
        if size > MAX_PACKAGE:
            raise HTTPException(413, "This template exceeds the 128 MiB package limit.")
        output.seek(0)
        cleanup = resources.pop_all()

    filename = f"template-{manifest['templateId']}-v{revision}.mockup"
    return PackageDownload(output, cleanup, headers={
        "Content-Disposition": f'attachment; filename="{filename}"', "Content-Length": str(size),
    })


class PackageDownload(StreamingResponse):
    def __init__(self, output, cleanup, headers):
        self.cleanup = cleanup
        super().__init__(iter(lambda: output.read(CHUNK), b""), media_type="application/zip", headers=headers)

    async def __call__(self, scope, receive, send):
        with self.cleanup:
            await super().__call__(scope, receive, send)


def check_directory_size(path: Path) -> None:
    # Reject unbounded central directories before ZipFile allocates member records.
    # Studio packages use standard single-disk ZIP with no archive comment or ZIP64.
    end = path.stat().st_size - ZIP_END.size
    if end < 0:
        raise BadZipFile("Missing ZIP directory")
    with path.open("rb") as stream:
        starts_with_entry = stream.read(4) == b"PK\x03\x04"
        stream.seek(end)
        signature, disk, directory_disk, local_count, count, size, offset, comment = ZIP_END.unpack(
            stream.read(ZIP_END.size))
    if (not starts_with_entry or signature != b"PK\x05\x06" or disk or directory_disk or comment
            or local_count != count or not 2 <= count <= MAX_ENTRIES or size > 16 * 1024 or offset + size != end):
        raise BadZipFile("Unsupported ZIP directory")


def archive_members(archive: ZipFile) -> dict:
    members = {}
    total = 0
    for info in archive.infolist():
        name = info.orig_filename
        parts = name.split("/")
        source = (len(parts) == 2 and parts[0] == "assets" and len(parts[1]) == 64
                  and all(char in "0123456789abcdef" for char in parts[1]))
        if (name in members or (name not in {"manifest.json", "preview.webp"} and not source)
                or name != info.filename or info.flag_bits & 1
                or S_IFMT(info.external_attr >> 16) not in {0, S_IFREG}
                or info.compress_type not in {ZIP_STORED, ZIP_DEFLATED}):
            raise HTTPException(422, "The package contains an unsafe or duplicate entry.")
        limit = {"manifest.json": MAX_MANIFEST, "preview.webp": MAX_PREVIEW}.get(name, MAX_BYTES)
        total += info.file_size
        if not 0 < info.file_size <= limit or total > MAX_PACKAGE or len(members) >= MAX_ENTRIES:
            raise HTTPException(413, "The package exceeds the supported entry or size limit.")
        members[name] = info
    if not {"manifest.json", "preview.webp"}.issubset(members):
        raise HTTPException(422, "The package is missing its manifest or preview.")
    return members


def read_manifest(archive: ZipFile, members: dict) -> dict:
    manifest = json.loads(archive.read(members["manifest.json"]).decode("utf-8"))
    if not isinstance(manifest, dict) or manifest.get("schemaVersion") != 1 or manifest.get("rendererMinVersion") not in (1, 2):
        raise HTTPException(422, "This template package requires a different Studio version.")
    if next(manifest_validator.iter_errors(manifest), None):
        raise HTTPException(422, "The template package manifest is invalid.")
    TemplateMetadata(**{key: manifest[key] for key in TemplateMetadata.model_fields})
    layout = snapshot(manifest["layout"])
    if manifest["rendererMinVersion"] != (2 if layout.get("layers") else 1):
        raise HTTPException(422, "The renderer version does not match the layout.")
    assets = {asset["id"] for asset in manifest["assets"]}
    if (layout != manifest["layout"] or layout["backgroundId"] != manifest["backgroundId"]
            or len(assets) != len(manifest["assets"]) or assets != referenced_assets(layout)
            or set(members) != {"manifest.json", "preview.webp", *("assets/" + asset for asset in assets)}):
        raise HTTPException(422, "The package asset list does not match the layout and archive entries.")
    return manifest


def read_preview(archive: ZipFile, details: dict) -> bytes:
    preview = archive.read("preview.webp")
    if len(preview) != details["bytes"] or digest(preview) != details["sha256"]:
        raise HTTPException(422, "The package preview hash does not match.")
    with Image.open(io.BytesIO(preview), formats=["WEBP"]) as image:
        if max(image.size) > 320 or image.n_frames != 1:
            raise HTTPException(422, "The package preview has invalid dimensions or frames.")
        image.load()
    return preview


def stage_asset(archive: ZipFile, directory: Path, asset: dict) -> tuple[Path, Asset, bytes]:
    name = safe_name(asset["name"])
    asset_id = asset["id"]
    entry = "assets/" + asset_id
    if archive.getinfo(entry).file_size != asset["bytes"]:
        raise HTTPException(422, "A package asset size does not match the manifest.")
    path = directory / asset_id
    hashed = hashlib.sha256()
    size = 0
    with archive.open(entry) as source, path.open("xb") as target:
        for chunk in iter(lambda: source.read(CHUNK), b""):
            size += len(chunk)
            if size > asset["bytes"]:
                raise HTTPException(413, "A package asset exceeds its declared size.")
            hashed.update(chunk)
            target.write(chunk)
    if size != asset["bytes"] or hashed.hexdigest() != asset_id:
        raise HTTPException(422, "A package asset hash does not match the manifest.")
    imported, thumbnail = prepare_image(path, asset_id, name, size)
    if imported.model_dump(exclude={"schemaVersion"}) != asset:
        raise HTTPException(422, "A package image does not match its recorded metadata.")
    return path, imported, thumbnail


def import_package_file(request: Request, path: Path) -> TemplateSummary:
    with TemporaryDirectory() as staging:
        try:
            check_directory_size(path)
            with ZipFile(path) as archive:
                manifest = read_manifest(archive, archive_members(archive))
                preview = read_preview(archive, manifest["preview"])
                images = [stage_asset(archive, Path(staging), asset) for asset in manifest["assets"]]
        except (BadZipFile, UnidentifiedImageError, ValueError, OSError, RuntimeError,
                EOFError, RecursionError, Image.DecompressionBombError, ZlibError) as exc:
            raise HTTPException(422, "The template package is unreadable or malformed.") from exc
        root = request.app.state.data_root
        with request.app.state.engine.begin() as connection:
            connection.exec_driver_sql("BEGIN IMMEDIATE")
            for staged, asset, thumbnail in images:
                if file_path(root, asset.id, "originals").is_file():
                    source_path(root, asset.model_dump())
                store_image(root, connection, staged, asset, thumbnail)
            return insert_revision(connection, manifest, preview, None)


@router.post("/import", status_code=201)
async def import_package(request: Request) -> TemplateSummary:
    with package_slot():
        try:
            with NamedTemporaryFile(delete=False) as temporary:
                path = Path(temporary.name)
                size = 0
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > MAX_PACKAGE:
                        raise HTTPException(413, "Choose a .mockup package of at most 128 MiB.")
                    temporary.write(chunk)
            return await run_in_threadpool(import_package_file, request, path)
        except ClientDisconnect:
            raise HTTPException(499, "Package upload cancelled.") from None
        finally:
            if "path" in locals():
                path.unlink(missing_ok=True)
