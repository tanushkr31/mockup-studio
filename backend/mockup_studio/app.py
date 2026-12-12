import json
import os
from contextlib import asynccontextmanager
from hmac import compare_digest
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from starlette.exceptions import HTTPException

from .assets import router as assets_router
from .contracts import REPO, Health, Readiness
from .db import migrate, open_database
from .rendering import router as render_router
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
            yield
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
        if request.url.path.startswith("/api/") and request.url.path != "/api/health":
            if request.method not in {"GET", "HEAD"} and request.headers.get("origin") not in origins:
                return error(403, "invalid_origin", "Open this action from the Studio window.")
            provided = request.headers.get("authorization", "")
            if not provided.isascii() or not compare_digest(provided, f"Bearer {token}"):
                return error(401, "invalid_session", "Open the current Studio link from start.ps1.")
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
    app.include_router(render_router)
    app.include_router(template_router)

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
