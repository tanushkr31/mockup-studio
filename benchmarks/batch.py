"""Exercise the durable API on synthetic sources in a disposable Windows data root."""
import argparse
import io
import json
import time
from pathlib import Path
from statistics import median, quantiles
from tempfile import TemporaryDirectory
from uuid import uuid4

from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT
from PIL import Image


def run(count, width):
    origin = "http://127.0.0.1:8765"
    with TemporaryDirectory() as tmp, TestClient(create_app(Path(tmp), "bench"), base_url=origin,
            headers={"Authorization": "Bearer bench", "Origin": origin}) as client:
        def post(path, **kwargs):
            response = client.post("/api/" + path, **kwargs)
            response.raise_for_status()
            return response.json()

        ids = []
        for name, size, color in [("room", (width, width * 9 // 16), "#dde3ea"), ("poster", (120, 180), "#662233")]:
            data = io.BytesIO()
            Image.new("RGB", size, color).save(data, "PNG")
            ids.append(post("assets", content=data.getvalue(), headers={"x-asset-name": name + ".png"})["id"])
        layout = {**DEFAULT_LAYOUT, "backgroundId": ids[0], "artworkId": ids[1]}
        template = post("templates", json={"title": "Benchmark", "layout": layout})
        job = str(uuid4())
        items = [{"name": str(i), "revision": 1, "templateId": template["templateId"],
                  "mapping": {"poster": ids[1]}} for i in range(count)]
        start = time.monotonic()
        post("jobs", json={"id": job, "title": "Benchmark", "items": items})
        requests = []
        while True:
            sample = time.monotonic()
            state = client.get("/api/jobs").json()["jobs"][0]
            requests.append((time.monotonic() - sample) * 1000)
            if state["state"] == "succeeded":
                break
            if state["state"] == "failed" or time.monotonic() - start > 600:
                raise RuntimeError(state)
            time.sleep(.05)
        outputs = list((Path(tmp) / "outputs" / job).glob("*.png"))
        assert len(outputs) == count
        print(json.dumps({"count": count, "width": width, "seconds": round(time.monotonic()-start, 3),
                          "statusRequestP50Ms": round(median(requests), 2),
                          "statusRequestP95Ms": round(quantiles(requests, n=100)[94], 2),
                          "bytes": sum(p.stat().st_size for p in outputs)}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, choices=[1, 100, 500], default=100)
    parser.add_argument("--width", type=int, choices=[640, 3840], default=640)
    args = parser.parse_args()
    run(args.count, args.width)
