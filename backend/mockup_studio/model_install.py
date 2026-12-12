"""Opt-in, resumable installation from the pinned scene catalogue."""
import hashlib
import json
import shutil
import time
from threading import Event, Lock, Thread
from typing import Literal
from urllib.request import Request as UrlRequest
from urllib.request import urlopen

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from .assets import atomic_bytes
from .scenes import artifact_path, available, catalogue

router = APIRouter(prefix="/api/model-install")
ACTIVE = {"starting", "downloading", "verifying", "cancelling"}


class InstallRequest(BaseModel):
    model: Literal["sd15", "sdxl"]
    acceptDownload: Literal[True]


class Installation:
    def __init__(self, root):
        self.root = root.resolve()
        self.path = self.root / "model-install.json"
        if self.path.is_symlink():
            raise ValueError("The install record has been redirected.")
        self.lock = Lock()
        self.cancel = Event()
        self.thread = None
        try:
            self.state = json.loads(self.path.read_text())
        except (FileNotFoundError, ValueError):
            self.state = {"state": "idle"}
        if self.state.get("state") in ACTIVE:
            self.update(state="interrupted", error="Studio stopped. Resume to continue the download.")

    def update(self, **values):
        with self.lock:
            self.state = {**self.state, **values}
            atomic_bytes(self.path, json.dumps(self.state).encode())

    def snapshot(self):
        with self.lock:
            return dict(self.state)

    def start(self, model):
        with self.lock:
            if self.thread and self.thread.is_alive():
                raise HTTPException(409, "Another model installation is active.")
            self.cancel.clear()
            self.state = {"state": "starting", "model": model, "downloaded": 0,
                          "total": sum(s["size"] for s in self.specs(model)), "error": None}
            atomic_bytes(self.path, json.dumps(self.state).encode())
            self.thread = Thread(target=self.run, args=(model,), daemon=True)
            self.thread.start()

    @staticmethod
    def specs(model):
        return [catalogue["runtime"], catalogue["models"][model]]

    def check_cancel(self):
        if self.cancel.is_set():
            raise InterruptedError("Installation cancelled. Partial downloads are kept for resume.")

    def run(self, model):
        try:
            completed = 0
            for spec in self.specs(model):
                self.check_cancel()
                target = artifact_path(self.root, spec)
                partial = target.with_name(target.name + ".partial")
                if partial.resolve() != partial:
                    raise ValueError("The partial download location has been redirected.")
                target.parent.mkdir(parents=True, exist_ok=True)
                source = target if target.exists() else partial
                if not target.exists():
                    offset = partial.stat().st_size if partial.exists() else 0
                    if offset > spec["size"]:
                        raise ValueError("Partial file is too large. Move it aside before retrying.")
                    if shutil.disk_usage(self.root).free < spec["size"] - offset + 256 * 1024**2:
                        raise ValueError("Insufficient storage. Free space and retry.")
                    self.update(state="downloading", file=spec["name"], downloaded=completed + offset)
                    if offset < spec["size"]:
                        request = UrlRequest(spec["url"], headers={"Range": f"bytes={offset}-"})
                        with urlopen(request, timeout=15) as response:
                            if not response.geturl().startswith("https://"):
                                raise ValueError("The download redirected to an insecure location.")
                            if offset and (response.status != 206 or not response.headers.get(
                                    "Content-Range", "").startswith(f"bytes {offset}-")):
                                raise ValueError("Server did not resume the file. Partial download kept.")
                            last_save = time.monotonic()
                            with partial.open("ab") as stream:
                                while True:
                                    self.check_cancel()
                                    chunk = response.read(1024 * 1024)
                                    if not chunk:
                                        break
                                    if offset + len(chunk) > spec["size"]:
                                        raise ValueError("Download exceeds its pinned size.")
                                    stream.write(chunk)
                                    offset += len(chunk)
                                    if time.monotonic() - last_save >= 0.5:
                                        self.update(downloaded=completed + offset)
                                        last_save = time.monotonic()
                        if offset != spec["size"]:
                            raise ValueError("Download interrupted. Retry to resume.")
                self.update(state="verifying", file=spec["name"], downloaded=completed + spec["size"])
                digest = hashlib.sha256()
                with source.open("rb") as stream:
                    while chunk := stream.read(1024 * 1024):
                        self.check_cancel()
                        digest.update(chunk)
                if digest.hexdigest() != spec["sha256"]:
                    raise ValueError("Checksum mismatch. Move the affected file aside before retrying.")
                if source == partial:
                    # Never overwrite an existing model, including a concurrent manual install.
                    partial.rename(target)
                completed += spec["size"]
            self.update(state="complete", downloaded=completed, error=None)
        except InterruptedError as exc:
            self.update(state="cancelled", error=str(exc))
        except (OSError, ValueError) as exc:
            self.update(state="failed", error=str(exc)[:500])

    def stop(self):
        with self.lock:
            if self.thread and self.thread.is_alive():
                self.cancel.set()
                self.state = {**self.state, "state": "cancelling"}
                atomic_bytes(self.path, json.dumps(self.state).encode())

    def close(self):
        self.stop()
        if self.thread:
            self.thread.join(timeout=20)


@router.get("")
def status(request: Request):
    root = request.app.state.data_root
    return {"installation": request.app.state.model_install.snapshot(),
            "freeBytes": shutil.disk_usage(root).free,
            "modelDirectory": str(root / "models"),
            "runtime": {"revision": catalogue["revision"], "bytes": catalogue["runtime"]["size"]},
            "models": {key: {**spec, "present": available(root, key)}
                       for key, spec in catalogue["models"].items()}}


@router.post("", status_code=202)
def install(request: Request, payload: InstallRequest):
    request.app.state.model_install.start(payload.model)
    return request.app.state.model_install.snapshot()


@router.post("/cancel")
def cancel(request: Request):
    request.app.state.model_install.stop()
    return request.app.state.model_install.snapshot()
