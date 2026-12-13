import asyncio
import json
import os
from contextlib import asynccontextmanager
from hmac import compare_digest
from pathlib import Path

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from starlette.exceptions import HTTPException

from .assets import router as assets_router
from .batches import Scheduler, snapshot
from .batches import router as batch_router
from .contracts import REPO, Health, Readiness
from .db import migrate, open_database
from .model_install import Installation
from .model_install import router as model_install_router
from .renames import router as rename_router
from .rendering import router as render_router
from .scenes import router as scene_router
from .templates import router as template_router


def error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"code": code, "message": message, "details": None, "retryable": status in (429, 503)},
    )


def create_app(
    root: Path,
    token: str,
    port: int = 8765,
    *,
    dev: bool = False,
) -> FastAPI:
    if not token or not token.isascii():
        raise ValueError("Set a per-launch capability before starting Mockup Studio.")
    host = f"127.0.0.1:{port}"
    origins = {f"http://{host}"}
    if dev:
        origins.add("http://127.0.0.1:5173")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = open_database(root)
        try:
            migrate(engine)
            app.state.engine = engine
            app.state.scheduler = Scheduler(root, engine)
            with app.state.scheduler.active():
                app.state.model_install = Installation(root)
                try:
                    yield
                finally:
                    app.state.model_install.close()
        finally:
            engine.dispose()

    app = FastAPI(
        title="Mockup Studio",
        version="0.1.0",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    app.state.data_root = root

    @app.middleware("http")
    async def authenticate(request: Request, call_next):
        if request.headers.get("host") != host:
            return error(400, "invalid_host", "Open Mockup Studio on its launcher address.")
        if request.url.path == "/api/session":
            # Only Studio JavaScript may refresh a launch capability. A foreign
            # page cannot forge Fetch Metadata or send this header without CORS.
            origin = request.headers.get("origin")
            trusted = origin in origins if origin else (
                request.headers.get("sec-fetch-site") == "same-origin"
            )
            if request.headers.get("x-studio-session") != "refresh" or not trusted:
                return error(403, "invalid_origin", "Refresh the session from the Studio window.")
        elif request.url.path.startswith("/api/") and request.url.path != "/api/health":
            if request.method not in {"GET", "HEAD"} and request.headers.get("origin") not in origins:
                return error(403, "invalid_origin", "Open this action from the Studio window.")
            provided = request.headers.get("authorization", "")
            if not provided.isascii() or not compare_digest(provided, f"Bearer {token}"):
                return error(401, "invalid_session", "Studio session expired. Reload Studio to reconnect.")
            if request.method == "POST" and request.url.path in {
                "/api/jobs", "/api/jobs/csv", "/api/jobs/preflight", "/api/jobs/preview", "/api/scenes",
                "/api/renames/preview",
            }:
                length = request.headers.get("content-length", "")
                if not length.isdecimal() or "transfer-encoding" in request.headers:
                    return error(411, "length_required", "Send a mapping with a known size.")
                if int(length) > 8 * 1024 * 1024:
                    return error(413, "mapping_too_large", "Keep batch mappings below 8 MiB.")
        response = await call_next(request)
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' blob: data:; connect-src 'self'; "
            "frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        )
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(HTTPException)
    async def handle_http_error(_request, exc):
        return error(exc.status_code, f"http_{exc.status_code}", str(exc.detail))

    @app.exception_handler(RequestValidationError)
    async def handle_validation(_request, exc):
        message = exc.errors()[0]["msg"]
        return error(422, "invalid_input", message)

    @app.get("/api/health")
    def health() -> Health:
        return Health(status="ok")

    @app.get("/api/session", include_in_schema=False)
    def session():
        return {"token": token}

    @app.get("/api/readiness")
    def readiness(request: Request) -> Readiness:
        with request.app.state.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return Readiness(
            core="ready", inference="not_configured",
            diagnosticsAvailable=(root / "diagnostics.json").is_file(),
        )

    @app.get("/api/system", response_model=None)
    def system():
        try:
            return json.loads((root / "diagnostics.json").read_text(encoding="utf-8-sig"))
        except (FileNotFoundError, json.JSONDecodeError):
            return error(404, "diagnostics_missing", "Run doctor.ps1 to collect local diagnostics.")

    ui = REPO / "apps/web/dist"
    app.include_router(assets_router)
    app.include_router(model_install_router)
    app.include_router(render_router)
    app.include_router(template_router)
    app.include_router(batch_router)
    app.include_router(scene_router)
    app.include_router(rename_router)

    @app.websocket("/api/events")
    async def events(socket: WebSocket):
        if socket.headers.get("host") != host or socket.headers.get("origin") not in origins:
            await socket.close(code=1008)
            return
        await socket.accept()
        try:
            supplied = await asyncio.wait_for(socket.receive_text(), timeout=5)
            if not supplied.isascii() or not compare_digest(supplied, token):
                await socket.close(code=1008)
                return
            seq = -1
            while True:
                state = await asyncio.to_thread(snapshot, app.state.engine)
                if state["seq"] != seq:
                    await socket.send_json(state)
                    seq = state["seq"]
                try:
                    await asyncio.wait_for(socket.receive_text(), timeout=0.75)
                except TimeoutError:
                    pass
        except (TimeoutError, WebSocketDisconnect):
            return

    @app.post("/api/shutdown", include_in_schema=False)
    async def shutdown(request: Request):
        event = getattr(request.app.state, "shutdown", None)
        if event is None:
            return error(409, "supervisor_unavailable", "This session is not managed by the launcher.")
        event.set()
        return {"status": "stopping"}

    if ui.is_dir():
        app.mount("/", StaticFiles(directory=ui, html=True), name="web")
    else:
        @app.get("/", include_in_schema=False)
        def missing_ui():
            return error(503, "ui_missing", "Run setup.ps1 to prepare the web interface.")
    return app


def configured_app() -> FastAPI:
    local_app_data = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData/Local"))
    root = Path(os.environ.get("MOCKUP_DATA_ROOT", local_app_data / "MockupStudio/data"))
    return create_app(
        root, os.environ.get("MOCKUP_TOKEN", ""), int(os.environ.get("MOCKUP_PORT", "8765")),
        dev=os.environ.get("MOCKUP_DEV") == "1",
    )
