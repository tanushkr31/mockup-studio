import json
from pathlib import Path

from .app import create_app
from .contracts import REPO

if __name__ == "__main__":
    schema = create_app(Path.cwd(), "contract-generator").openapi()
    (REPO / "schemas/openapi.json").write_text(
        json.dumps(schema, indent=2) + "\n", encoding="utf-8",
    )
