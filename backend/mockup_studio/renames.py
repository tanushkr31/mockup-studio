"""Bounded, journalled local renames. File contents are never opened for writing."""

import os
import re
from pathlib import Path
from threading import RLock
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from .contracts import REPO

router = APIRouter(prefix="/api/renames")
lock = RLock()
LIMIT = 2000


class RenameInput(BaseModel):
    folder: str = Field(min_length=1, max_length=1024)
    prefix: str = Field(min_length=1, max_length=100)


class RenameRow(BaseModel):
    before: str
    after: str
    identity: list[int]
    done: bool = False


class RenamePlan(BaseModel):
    id: str
    folder: str
    prefix: str
    state: str = "preview"
    error: str = ""
    rows: list[RenameRow]
    skipped: int


def identity(path: Path) -> list[int]:
    stat = path.stat(follow_symlinks=False)
    return [stat.st_dev, stat.st_ino, stat.st_size, stat.st_mtime_ns]


def folder_path(value: str, root: Path) -> Path:
    if "\x00" in value:
        raise HTTPException(422, "Enter a valid local folder path.")
    path = Path(value.strip().strip('"'))
    if not path.is_absolute() or str(path).startswith(("\\\\", "//")):
        raise HTTPException(422, "Enter an absolute local folder path, not a network path.")
    try:
        resolved = path.resolve(strict=True)
        # Reject junctions/symlinks anywhere along the supplied path.
        if any(p.is_symlink() or p.is_junction() for p in (path, *path.parents)):
            raise HTTPException(422, "Choose a folder without links or junctions.")
        if not resolved.is_dir():
            raise HTTPException(422, "The path must point to a folder.")
        for protected in (root.resolve(), REPO.resolve()):
            if resolved == protected or resolved.is_relative_to(protected):
                raise HTTPException(422, "Choose a working folder outside Studio's app and data folders.")
        return resolved
    except OSError:
        raise HTTPException(422, "Folder unavailable. Check the path and folder permissions.") from None


def plan_path(root: Path, plan_id: str) -> Path:
    if not re.fullmatch(r"[a-f0-9]{32}", plan_id):
        raise HTTPException(404, "Rename preview not found.")
    return root / "renames" / (plan_id + ".json")


def save(root: Path, plan: RenamePlan):
    target = plan_path(root, plan.id)
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(".tmp")
    with temporary.open("w", encoding="utf-8") as stream:
        stream.write(plan.model_dump_json())
        stream.flush()
        os.fsync(stream.fileno())
    temporary.replace(target)


def load(root: Path, plan_id: str) -> RenamePlan:
    try:
        return RenamePlan.model_validate_json(plan_path(root, plan_id).read_text("utf-8"))
    except FileNotFoundError:
        raise HTTPException(404, "Rename preview not found. Preview the folder again.") from None


def check_entry(path: Path):
    if path.is_symlink() or path.is_junction():
        raise HTTPException(422, f"Linked entry '{path.name}' is not supported.")


def build_plan(root: Path, value: RenameInput) -> RenamePlan:
    folder = folder_path(value.folder, root)
    prefix = value.prefix.strip()
    if not prefix or re.search(r'[<>:"/\\|?*\x00-\x1f]', prefix):
        raise HTTPException(422, "Enter a prefix without invalid filename characters.")
    files = []
    entries = set()
    with os.scandir(folder) as scan:
        for entry in scan:
            entries.add(entry.name.casefold())
            if len(entries) > 10000:
                raise HTTPException(422, "Choose a folder with at most 10,000 entries.")
            check_entry(Path(entry.path))
            if entry.is_file(follow_symlinks=False):
                files.append(Path(entry.path))
            if len(files) > LIMIT:
                raise HTTPException(422, "Rename up to 2,000 files at a time in a smaller folder.")
    rows = []
    for number, source in enumerate(sorted(files, key=lambda p: (p.name.casefold(), p.name)), 1):
        name = f"{prefix}{number:04d}{source.suffix}"
        if len(name) > 240 or len(str(folder / name)) > 250:
            raise HTTPException(422, "The resulting path is too long. Shorten the folder or prefix.")
        if source.name == name:
            continue
        if name.casefold() != source.name.casefold() and name.casefold() in entries:
            raise HTTPException(409, f"Destination '{name}' already exists. No files were renamed.")
        rows.append(RenameRow(before=source.name, after=name, identity=identity(source)))
    return RenamePlan(id=uuid4().hex, folder=str(folder), prefix=prefix,
                      rows=rows, skipped=len(files) - len(rows))


@router.post("/preview")
def preview(value: RenameInput, request: Request) -> RenamePlan:
    with lock:
        try:
            plan = build_plan(request.app.state.data_root, value)
            save(request.app.state.data_root, plan)
            return plan
        except OSError:
            raise HTTPException(422, "Cannot read this folder. Check permissions and try again.") from None


@router.get("/{plan_id}")
def read(plan_id: str, request: Request) -> RenamePlan:
    with lock:
        return load(request.app.state.data_root, plan_id)


@router.post("/{plan_id}/advance")
def advance(plan_id: str, request: Request) -> RenamePlan:
    """Advance at most 25 files, with a checkpoint after each. Retry is idempotent."""
    root = request.app.state.data_root
    with lock:
        plan = load(root, plan_id)
        if plan.state == "complete":
            return plan
        plan.error = ""
        try:
            folder = folder_path(plan.folder, root)
            pending = [row for row in plan.rows if not row.done]
            # Validate the entire remainder before any new mutation.
            for row in pending:
                source, target = folder / row.before, folder / row.after
                check_entry(source)
                check_entry(target)
                if not source.exists() and target.exists() and identity(target) == row.identity:
                    row.done = True  # Recover a rename interrupted before the checkpoint.
                    continue
                if not source.is_file() or identity(source) != row.identity:
                    raise HTTPException(409, f"'{row.before}' changed since preview. No further files renamed.")
                if target.exists() and not source.samefile(target):
                    raise HTTPException(409, f"Destination '{row.after}' now exists. No further files renamed.")
            for row in [row for row in pending if not row.done][:25]:
                source, target = folder / row.before, folder / row.after
                check_entry(source)
                if identity(source) != row.identity:
                    raise HTTPException(409, f"'{row.before}' changed. No further files renamed.")
                if os.name == "nt":
                    os.rename(source, target)  # Windows rename refuses to replace an existing file.
                else:
                    os.link(source, target)
                    source.unlink()
                row.done = True
                save(root, plan)
            plan.state = "complete" if all(row.done for row in plan.rows) else "paused"
        except (OSError, HTTPException) as exc:
            plan.state = "failed"
            plan.error = str(exc.detail) if isinstance(exc, HTTPException) else (
                "Rename stopped. Check folder permissions and file locks, then retry."
            )
        save(root, plan)
        return plan
