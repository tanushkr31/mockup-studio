import hashlib
import json
import random
import subprocess
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Literal
from uuid import UUID
from zipfile import ZipFile

from fastapi import APIRouter, HTTPException, Request
from PIL import Image, ImageDraw
from pydantic import BaseModel, Field

from .assets import encoded, file_path, import_image, load_image
from .contracts import DEFAULT_LAYOUT, REPO
from .templates import SaveTemplate, save_revision

router = APIRouter()
catalogue = json.loads((REPO / "manifests/scene-runtime.json").read_text())
Provider = Literal["fixture", "sd15", "sdxl"]


class Scene(BaseModel):
    id: UUID
    provider: Provider
    preset: str = Field(min_length=1, max_length=60)
    prompt: str = Field(min_length=1, max_length=2048)
    seed: int = Field(ge=0, le=2147483643)
    variants: int = Field(ge=1, le=4)
    reference: str | None = Field(default=None, pattern="^[0-9a-f]{64}$")
    sourceNotes: str = Field(default="", max_length=500)


def artifact_path(root, spec):
    path = root.resolve() / "models" / spec["name"]
    if path != path.resolve():
        raise ValueError("The model location has been redirected.")
    return path


def available(root, model):
    for spec in [catalogue["runtime"], catalogue["models"][model]]:
        path = artifact_path(root, spec)
        if not path.is_file() or path.stat().st_size != spec["size"]:
            return False
    return True


@router.get("/api/models")
def models(request: Request):
    return {"revision": catalogue["revision"], "models": {k: available(request.app.state.data_root, k)
                                                          for k in catalogue["models"]}}


@router.post("/api/scenes", status_code=201)
def generate(request: Request, scene: Scene):
    root = request.app.state.data_root
    if scene.reference and not file_path(root, scene.reference, "originals").is_file():
        raise HTTPException(422, "The selected reference is missing.")
    if scene.provider != "fixture" and not available(root, scene.provider):
        raise HTTPException(409, "Install the selected model and Vulkan runtime first.")
    digest = hashlib.sha256(scene.model_dump_json().encode()).hexdigest()
    job = str(scene.id)
    with request.app.state.engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        prior = db.exec_driver_sql("SELECT request_hash FROM jobs WHERE id=?", (job,)).scalar()
        if prior and prior != digest:
            raise HTTPException(409, "Scene request ID already used.")
        if not prior:
            db.exec_driver_sql("INSERT INTO jobs(id,title,state,created,request_hash,total) VALUES(?,?,'queued',?,?,?)",
                               (job, scene.preset + " scene", time.time(), digest, scene.variants))
            for i in range(scene.variants):
                recipe = {**scene.model_dump(exclude={"id"}), "kind": "scene", "seed": scene.seed+i,
                          "runtime": catalogue["revision"] if scene.provider != "fixture" else "fixture-v1",
                          "modelHash": catalogue["models"].get(scene.provider, {}).get("sha256")}
                db.exec_driver_sql("INSERT INTO job_items(job,idx,name,recipe) VALUES(?,?,?,?)",
                                   (job, i, f"scene-{i+1}.png", json.dumps(recipe)))
    request.app.state.scheduler.wake.set()
    return {"id": job}


def fixture_scene(recipe):
    seed = hashlib.sha256((recipe["prompt"] + str(recipe["seed"])).encode()).digest()
    rng = random.Random(seed)
    tint = rng.randint(180, 225)
    image = Image.new("RGB", (768, 512), (tint, tint-6, tint-12))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 435, 768, 512), fill="#a48668")
    x = rng.randint(40, 100)
    draw.rectangle((x, 376, x+570, 387), fill="#735945")
    for leg in (x+14, x+544):
        draw.rectangle((leg, 388, leg+9, 476), fill="#45423e")
    return encoded(image)


def native_scene(root, recipe):
    model = catalogue["models"][recipe["provider"]]
    archive = catalogue["runtime"]
    model_path = artifact_path(root, model)
    for spec in (archive, model):
        with artifact_path(root, spec).open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != spec["sha256"]:
                raise ValueError("Runtime or model hash mismatch. Repair the local files.")
    with TemporaryDirectory(dir=root) as tmp:
        directory = Path(tmp)
        with ZipFile(artifact_path(root, archive)) as package:
            for entry in package.infolist():
                if not (directory / entry.filename).resolve().is_relative_to(directory):
                    raise ValueError("Runtime archive contains an invalid path.")
            package.extractall(directory)
        executable, = directory.rglob("sd-cli.exe")
        size = "1024" if recipe["provider"] == "sdxl" else "512"
        result = directory / "scene.png"
        args = [str(executable), "-m", str(model_path), "-p", recipe["prompt"], "--seed", str(recipe["seed"]),
                "-W", size, "-H", size, "--steps", "20", "--backend", "vulkan0", "-o", str(result)]
        with (directory / "runtime.log").open("wb") as log:
            process = subprocess.run(args, cwd=executable.parent, stdout=log, stderr=subprocess.STDOUT,
                                     timeout=1800, creationflags=subprocess.CREATE_NO_WINDOW, check=False)
        if process.returncode or not result.is_file():
            raise ValueError(f"Scene runtime exited with code {process.returncode}. Check GPU memory and driver.")
        return encoded(load_image(result)[0])


@router.post("/api/scenes/{job}/{idx}/approve")
def approve(request: Request, job: UUID, idx: int):
    from .batches import folder
    with request.app.state.engine.connect() as db:
        row = db.exec_driver_sql("SELECT recipe,digest,name FROM job_items WHERE job=? AND idx=? AND state='done'",
                                 (str(job), idx)).mappings().first()
    if not row or json.loads(row.recipe).get("kind") != "scene":
        raise HTTPException(404, "Completed scene unavailable.")
    path = folder(request.app.state.data_root, str(job)) / row.name
    if path.resolve() != path or not path.is_file():
        raise HTTPException(404, "Scene output unavailable.")
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != row.digest:
            raise HTTPException(409, "Scene output has changed.")
    return import_image(request, path, row.digest, row.name, path.stat().st_size)


@router.post("/api/scenes/{job}/{idx}/template", status_code=201)
def scene_template(request: Request, job: UUID, idx: int):
    asset = approve(request, job, idx)
    with request.app.state.engine.connect() as db:
        recipe = json.loads(db.exec_driver_sql("SELECT recipe FROM job_items WHERE job=? AND idx=?",
                                               (str(job), idx)).scalar_one())
    notes = (f"{recipe['provider']} · {recipe['runtime']} · seed {recipe['seed']}\n"
             f"Model: {recipe['modelHash'] or 'Illustrated fixture'}\n"
             f"Reference: {recipe['reference'] or 'None'}\n{recipe['sourceNotes']}\n{recipe['prompt']}")
    return save_revision(request, SaveTemplate(title=recipe["preset"] + " · " + str(recipe["seed"]),
                         sourceNotes=notes[:2000], layout={**DEFAULT_LAYOUT, "backgroundId": asset.id}))
