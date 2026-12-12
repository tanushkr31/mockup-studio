import json

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from mockup_studio.app import create_app
from mockup_studio.contracts import DEFAULT_LAYOUT, REPO
from mockup_studio.db import open_database
from sqlalchemy import text


def test_session_refresh_is_local_and_survives_restart(tmp_path):
    for token in ("first-launch", "second-launch"):
        with TestClient(create_app(tmp_path, token), base_url="http://127.0.0.1:8765") as client:
            assert client.get("/api/session").status_code == 403
            headers = {"X-Studio-Session": "refresh", "Sec-Fetch-Site": "same-origin"}
            for foreign in (
                {"Sec-Fetch-Site": "cross-site"},
                {"Sec-Fetch-Site": "same-site"},
                {"Origin": "https://foreign.invalid"},
                {"Origin": "null"},
                {"Host": "foreign.invalid:8765"},
            ):
                assert client.get("/api/session", headers={**headers, **foreign}).status_code in (400, 403)
            response = client.get("/api/session", headers=headers)
            assert response.json() == {"token": token}
            assert response.headers["cache-control"] == "no-store"
            assert "access-control-allow-origin" not in response.headers
            auth = {"Authorization": f"Bearer {response.json()['token']}"}
            assert client.get("/api/readiness", headers=auth).status_code == 200
            assert client.get("/api/readiness", headers={"Authorization": "Bearer expired"}).status_code == 401
            assert client.put("/api/draft", headers=auth, json={}).status_code == 403

    with TestClient(create_app(tmp_path, "dev-launch", dev=True),
                    base_url="http://127.0.0.1:8765") as client:
        response = client.get("/api/session", headers={
            "X-Studio-Session": "refresh", "Origin": "http://127.0.0.1:5173",
            "Sec-Fetch-Site": "same-site",
        })
        assert response.json() == {"token": "dev-launch"}


def test_local_health_and_upgrade(tmp_path):
    previous = tmp_path / "previous"
    engine = open_database(previous)
    config = Config()
    config.set_main_option("script_location", str(REPO / "backend/mockup_studio/migrations"))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "0001_assets")
        connection.execute(text(
            "INSERT INTO assets (id, name, width, height, format, bytes) "
            "VALUES ('previous', 'example.png', 1, 1, 'PNG', 1)"
        ))
        command.upgrade(config, "0002_draft")
        connection.execute(text("INSERT INTO drafts (id, body) VALUES (1, :body)"),
                           {"body": json.dumps({**DEFAULT_LAYOUT, "frame": "oak"})})
    engine.dispose()

    for data_root in (previous, tmp_path / "fresh"):
        app = create_app(data_root, "test-capability")
        with TestClient(app, base_url="http://127.0.0.1:8765") as client:
            assert client.get("/api/health").json() == {"status": "ok"}
            assert client.get("/api/readiness", headers={"Host": "wrong.invalid"}).status_code == 400
            assert client.get("/api/readiness").status_code == 401
            ready = client.get("/api/readiness", headers={"Authorization": "Bearer test-capability"})
            assert ready.json()["inference"] == "not_configured"
            with app.state.engine.connect() as connection:
                assert connection.execute(text("SELECT version_num FROM alembic_version")).scalar() == "0004_batches"
                if data_root == previous:
                    assert connection.execute(text("SELECT name FROM assets")).scalar() == "example.png"
                    prior = connection.execute(text("SELECT body, template_ref FROM drafts WHERE id=1")).one()
                    assert json.loads(prior.body)["frame"] == "oak"
                    assert prior.template_ref is None
