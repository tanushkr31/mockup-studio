import asyncio
import os

import uvicorn

from .app import configured_app


async def run():
    app = configured_app()
    app.state.shutdown = asyncio.Event()
    server = uvicorn.Server(uvicorn.Config(
        app, host="127.0.0.1", port=int(os.environ.get("MOCKUP_PORT", "8765")),
        proxy_headers=False, timeout_graceful_shutdown=8,
    ))
    task = asyncio.create_task(server.serve())
    shutdown = asyncio.create_task(app.state.shutdown.wait())
    await asyncio.wait((task, shutdown), return_when=asyncio.FIRST_COMPLETED)
    server.should_exit = True
    await task
    shutdown.cancel()


if __name__ == "__main__":
    asyncio.run(run())
