"""Durable, single-writer local render queue."""
import csv
import hashlib
import io
import json
import os
import shutil
import time
from concurrent.futures import ProcessPoolExecutor
from concurrent.futures.process import BrokenProcessPool
from contextlib import ExitStack, contextmanager
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryFile
from threading import Event, Thread
from types import SimpleNamespace
from typing import Annotated, Literal
from uuid import UUID
from zipfile import ZIP_STORED, ZipFile

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse
from PIL import Image
from pydantic import BaseModel, Field
from sqlalchemy import text

from .assets import atomic_bytes, encoded, file_path, load_image, safe_name
from .rendering import render, render_lock
from .scenes import fixture_scene, native_scene
from .templates import PackageDownload, package_slot, referenced_assets, revision_row

router = APIRouter(prefix="/api/jobs")
Hash = Annotated[str, Field(pattern="^[a-f0-9]{64}$")]


class Output(BaseModel):
    templateId: Annotated[str, Field(pattern="^[a-f0-9]{32}$")]
    revision: int = Field(ge=1)
    name: str = Field(min_length=1, max_length=96)
    mapping: dict[str, Hash] = Field(max_length=24)


class Batch(BaseModel):
    id: UUID
    title: str = Field(min_length=1, max_length=100)
    format: Literal["png", "jpeg", "webp"] = "png"
    longEdge: Literal[0, 1440, 3840] = 0
    items: list[Output] = Field(min_length=1, max_length=2000)


def folder(root, job):
    path = root.resolve() / "outputs" / str(UUID(job))
    if path.resolve() != path:
        raise HTTPException(403, "The output folder points outside the studio.")
    return path


def prepare(request, batch):
    manifests, checked, names = {}, set(), set()
    recipes = []
    budget = 0
    root = request.app.state.data_root
    for item in batch.items:
        key = item.templateId, item.revision
        if key not in manifests:
            manifests[key] = revision_row(request, *key)["manifest"]
        manifest = json.loads(manifests[key])
        layout = manifest["layout"]
        wall = layout.get("wall")
        slots = ({s["id"]: s for s in wall["slots"] if not s["groupId"]} |
                 {g["id"]: g for g in wall["splitGroups"]}) if wall else {"poster": layout}
        if not slots or set(slots) != set(item.mapping):
            raise HTTPException(422, f"{item.name} requires artwork for {', '.join(slots) or 'at least one slot'}.")
        for slot, asset in item.mapping.items():
            slots[slot]["artworkId"] = asset
        for asset in referenced_assets(layout) - checked:
            if not file_path(root, asset, "originals").is_file():
                raise HTTPException(422, f"{item.name} references missing artwork or room.")
            checked.add(asset)
        name = safe_name(item.name) + "." + ("jpg" if batch.format == "jpeg" else batch.format)
        if Path(name).is_reserved() or item.name != item.name.rstrip(" .") or name.casefold() in names:
            raise HTTPException(422, f"Choose a unique Windows filename for {item.name}.")
        names.add(name.casefold())
        room = next(a for a in manifest["assets"] if a["id"] == layout["backgroundId"])
        scale = batch.longEdge / max(room["width"], room["height"]) if batch.longEdge else 1
        budget += round(room["width"] * scale) * round(room["height"] * scale) * 5 + 65536
        recipes.append((name, {**item.model_dump(), "layout": layout, "format": batch.format,
                               "longEdge": batch.longEdge, "upscaled": scale > 1}))
    if budget > shutil.disk_usage(root).free:
        raise HTTPException(507, "The output drive has insufficient space for this batch.")
    return recipes, budget


@router.post("/preflight")
def preflight(request: Request, batch: Batch):
    recipes, budget = prepare(request, batch)
    return {"files": [name for name, _ in recipes], "estimatedBytes": budget,
            "upscaled": any(item["upscaled"] for _, item in recipes),
            "folder": str(folder(request.app.state.data_root, str(batch.id)))}


class CsvMapping(BaseModel):
    csv: str = Field(max_length=1_000_000)


@router.post("/csv")
def csv_mapping(request: Request, payload: CsvMapping):
    reader = csv.DictReader(io.StringIO(payload.csv.lstrip("\ufeff")), strict=True)
    fields = {"set_id", "template_id", "revision", "slot_id", "artwork_path", "output_name"}
    if set(reader.fieldnames or ()) != fields or len(reader.fieldnames) != len(fields):
        raise HTTPException(422, "Use the six column headings shown in Batch Studio.")
    groups = {}
    try:
        with request.app.state.engine.connect() as db:
            for i, row in enumerate(reader, 2):
                if i > 48001 or None in row or not all(row.values()):
                    raise HTTPException(422, f"Invalid or excessive rows at line {i}.")
                assets = db.exec_driver_sql("SELECT id FROM assets WHERE id=? OR name=? LIMIT 2",
                                            (row["artwork_path"], row["artwork_path"])).scalars().all()
                if len(assets) != 1:
                    raise HTTPException(422, f"Line {i} needs a unique imported artwork name or hash.")
                key = row["set_id"], row["template_id"], row["revision"]
                item = groups.setdefault(key, {"templateId": key[1], "revision": key[2],
                                               "name": row["output_name"], "mapping": {}})
                if row["slot_id"] in item["mapping"] or row["output_name"] != item["name"] or len(groups) > 2000:
                    raise HTTPException(422, f"Conflicting mapping or too many outputs at line {i}.")
                item["mapping"][row["slot_id"]] = assets[0]
        return [Output.model_validate(item) for item in groups.values()]
    except (ValueError, csv.Error) as exc:
        raise HTTPException(422, "Invalid CSV values or quoting.") from exc


@router.post("/preview", response_model=None)
def preview(request: Request, batch: Batch):
    recipes, _ = prepare(request, batch)
    with render_lock:
        return Response(encoded(render(request, recipes[0][1]["layout"], True, 640)), media_type="image/png")


@router.post("", status_code=201)
def enqueue(request: Request, batch: Batch):
    job = str(batch.id)
    digest = hashlib.sha256(batch.model_dump_json().encode()).hexdigest()
    recipes, _ = prepare(request, batch)
    with request.app.state.engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        prior = db.exec_driver_sql("SELECT request_hash FROM jobs WHERE id=?", (job,)).scalar()
        if prior:
            if digest != prior:
                raise HTTPException(409, "This batch ID is already in use.")
        else:
            db.exec_driver_sql("INSERT INTO jobs(id,title,state,created,request_hash,total) VALUES(?,?,'queued',?,?,?)",
                               (job, batch.title, time.time(), digest, len(recipes)))
            db.exec_driver_sql("INSERT INTO job_items(job,idx,name,recipe) VALUES(?,?,?,?)",
                               [(job, i, name, json.dumps(recipe)) for i, (name, recipe) in enumerate(recipes)])
    request.app.state.scheduler.wake.set()
    return {"id": job}


def snapshot(engine):
    with engine.connect() as db:
        db.exec_driver_sql("BEGIN")
        seq = db.exec_driver_sql("SELECT seq FROM job_clock").scalar_one()
        jobs = db.exec_driver_sql("SELECT id,title,state,created,total,done,seconds,error, "
                                  "coalesce((SELECT json_extract(recipe,'$.kind') FROM job_items "
                                  "WHERE job=jobs.id AND idx=0),'batch') AS kind FROM jobs "
                                  "ORDER BY created DESC LIMIT 100").mappings()
        return {"seq": seq, "jobs": [dict(job) for job in jobs]}


@router.get("")
def jobs(request: Request):
    return snapshot(request.app.state.engine)


@router.get("/{job}/manifest")
def manifest(request: Request, job: UUID):
    with request.app.state.engine.connect() as db:
        rows = db.exec_driver_sql("SELECT idx,name,state,recipe,digest FROM job_items WHERE job=? ORDER BY idx",
                                  (str(job),)).mappings()
        items = [{**row, "recipe": json.loads(row["recipe"])} for row in rows]
    if not items:
        raise HTTPException(404, "Batch not found.")
    return {"job": job, "folder": str(folder(request.app.state.data_root, str(job))), "items": items}


@router.get("/{job}/files/{idx}")
def output(request: Request, job: UUID, idx: int):
    with request.app.state.engine.connect() as db:
        name = db.exec_driver_sql("SELECT name FROM job_items WHERE job=? AND idx=? AND state='done'",
                                  (str(job), idx)).scalar()
    path = folder(request.app.state.data_root, str(job)) / (name or "")
    if not name or path.resolve() != path or not path.is_file():
        raise HTTPException(404, "Output unavailable.")
    return FileResponse(path, filename=name)


@router.post("/{job}/{action}")
def control(request: Request, job: UUID, action: Literal["pause", "resume", "cancel", "retry"]):
    with request.app.state.engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        state = db.exec_driver_sql("SELECT state FROM jobs WHERE id=?", (str(job),)).scalar()
        transitions = {"pause": {"queued": "paused", "running": "pause_requested"},
                       "resume": {"paused": "queued"}, "retry": {"failed": "queued"},
                       "cancel": {"running": "cancel_requested", "queued": "cancelled",
                                  "pause_requested": "cancel_requested", "paused": "cancelled", "failed": "cancelled"}}
        target = transitions[action].get(state)
        if not target:
            raise HTTPException(409, "That action is unavailable in the current state.")
        db.exec_driver_sql("UPDATE jobs SET state=?,error=NULL WHERE id=?", (target, str(job)))
    request.app.state.scheduler.wake.set()
    return {"state": target}


@router.post("/{job}/folder/open")
def open_folder(request: Request, job: UUID):
    directory = folder(request.app.state.data_root, str(job))
    if not directory.is_dir():
        raise HTTPException(404, "The output folder appears after the first render.")
    os.startfile(directory, "explore")
    return {"opened": True}


@lru_cache(maxsize=1)
def cached_room(path, modified_ns):
    return load_image(path)[0]


def render_item(root, recipe):
    if recipe.get("kind") == "scene":
        return fixture_scene(recipe) if recipe["provider"] == "fixture" else native_scene(root, recipe)
    import cv2
    cv2.setNumThreads(1)
    context = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(data_root=root)))
    layout = recipe["layout"]
    path = file_path(root, layout["backgroundId"], "originals")
    with Image.open(path) as header:
        cacheable = header.width * header.height <= 8_000_000
    room = cached_room(path, path.stat().st_mtime_ns).copy() if cacheable else None
    return encoded(render(context, layout, False, background_image=room,
                          long_edge=recipe.get("longEdge", 0)), recipe["format"].upper())


@router.get("/{job}/zip", response_model=None)
def zip_outputs(request: Request, job: UUID):
    info = manifest(request, job)
    directory = folder(request.app.state.data_root, str(job))
    entries = [item for item in info["items"] if item["state"] == "done"]
    if not entries:
        raise HTTPException(409, "Wait for the first output to finish.")
    needed = 0
    for item in entries:
        path = directory / item["name"]
        if path.resolve() != path or not path.is_file():
            raise HTTPException(409, "An output is missing or has been moved.")
        needed += path.stat().st_size + 256
    if needed > min(512 * 1024**2, shutil.disk_usage(directory).free - 16 * 1024**2):
        raise HTTPException(413, "Use Open output folder for this batch. It exceeds the available ZIP budget.")
    with ExitStack() as resources:
        output = resources.enter_context(TemporaryFile(dir=directory))
        with package_slot(), ZipFile(output, "w", ZIP_STORED) as archive:
            archive.writestr("manifest.json", json.dumps(info, default=str))
            for item in entries:
                path = directory / item["name"]
                if path.resolve() != path or not path.is_file():
                    raise HTTPException(409, "An output is missing or has been moved.")
                archive.write(path, "images/" + path.name)
        size = output.tell()
        output.seek(0)
        cleanup = resources.pop_all()
    return PackageDownload(output, cleanup, headers={"Content-Disposition": f'attachment; filename="{job}.zip"',
                                                    "Content-Length": str(size)})


@contextmanager
def ownership(path):
    import msvcrt
    with path.open("a+b") as lock:
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as exc:
            raise RuntimeError("Another scheduler owns this studio data folder.") from exc
        yield


class Scheduler:
    def __init__(self, root, engine):
        self.root, self.engine = root, engine
        self.stop, self.wake = Event(), Event()
        self.thread = Thread(target=self.run, name="studio-batch")

    @contextmanager
    def active(self):
        with ownership(self.root / "db" / "scheduler.lock"):
            with self.engine.begin() as db:
                for prior, target in [("running", "queued"), ("pause_requested", "paused"),
                                      ("cancel_requested", "cancelled")]:
                    db.exec_driver_sql("UPDATE jobs SET state=? WHERE state=?", (target, prior))
            self.thread.start()
            try:
                yield
            finally:
                self.stop.set()
                self.wake.set()
                self.thread.join()

    def claim(self):
        with self.engine.begin() as db:
            db.exec_driver_sql("BEGIN IMMEDIATE")
            row = db.exec_driver_sql("SELECT i.* FROM job_items i JOIN jobs j ON i.job=j.id "
                                     "WHERE j.state IN ('queued','running') AND i.state='queued' "
                                     "ORDER BY j.created,i.idx LIMIT 1").mappings().first()
            if row:
                db.exec_driver_sql("UPDATE jobs SET state='running' WHERE id=?", (row.job,))
                db.exec_driver_sql("UPDATE job_items SET attempts=attempts+1 WHERE job=? AND idx=?", (row.job, row.idx))
            return row

    def process(self, row, pool):
        start = time.monotonic()
        path = folder(self.root, row.job) / row.name
        if path.resolve() != path:
            raise ValueError("Output path has been redirected.")
        if path.exists():
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != row.digest:
                    raise ValueError("Output filename is occupied. Move the existing file and retry.")
        else:
            data = pool.submit(render_item, self.root, json.loads(row.recipe)).result()
            digest = hashlib.sha256(data).hexdigest()
            with self.engine.begin() as db:
                db.exec_driver_sql("UPDATE job_items SET digest=? WHERE job=? AND idx=?", (digest, row.job, row.idx))
            atomic_bytes(path, data, replace=False)
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
                    raise ValueError("Output filename is occupied. Move the existing file and retry.")
        with self.engine.begin() as db:
            db.exec_driver_sql("UPDATE job_items SET state='done' WHERE job=? AND idx=?", (row.job, row.idx))
            db.exec_driver_sql("""UPDATE jobs SET done=done+1, seconds=seconds+?, state=CASE
                WHEN state='cancel_requested' THEN 'cancelled' WHEN done+1=total THEN 'succeeded'
                WHEN state='pause_requested' THEN 'paused' ELSE 'queued' END WHERE id=?""",
                               (time.monotonic() - start, row.job))

    def run(self):
        pool = ProcessPoolExecutor(max_workers=1)
        try:
            while not self.stop.is_set():
                row = self.claim()
                if not row:
                    self.wake.wait(1)
                    self.wake.clear()
                    continue
                try:
                    self.process(row, pool)
                except Exception as exc:  # noqa: BLE001 - isolate each worker failure in its job record.
                    if isinstance(exc, BrokenProcessPool):
                        pool.shutdown()
                        pool = ProcessPoolExecutor(max_workers=1)
                    with self.engine.begin() as db:
                        db.execute(text("UPDATE jobs SET state=CASE WHEN state='cancel_requested' THEN 'cancelled' "
                                        "ELSE 'failed' END,error=:error WHERE id=:id"),
                                   {"error": f"{row.name}: {exc}", "id": row.job})
        finally:
            pool.shutdown()
