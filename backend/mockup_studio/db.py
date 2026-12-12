import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import URL, create_engine, event
from sqlalchemy.engine import Engine


def open_database(root: Path) -> Engine:
    db_dir = root / "db"
    db_dir.mkdir(parents=True, exist_ok=True)
    url = URL.create("sqlite", database=str(db_dir / "studio.sqlite3"))
    engine = create_engine(url)

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")
        connection.execute("PRAGMA busy_timeout=5000")
        connection.create_function("studio_fold", 1, str.casefold, deterministic=True)

    with engine.connect() as connection:
        connection.exec_driver_sql("PRAGMA journal_mode=WAL")
    return engine


def migrate(engine: Engine) -> None:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).with_name("migrations")))
    head = ScriptDirectory.from_config(config).get_current_head()
    with engine.connect() as connection:
        has_version = connection.exec_driver_sql(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='alembic_version'"
        ).scalar()
        version = connection.exec_driver_sql("SELECT version_num FROM alembic_version").scalar() if has_version else None
    if version and version != head:
        source = Path(engine.url.database)
        suffix = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        with (
            closing(sqlite3.connect(source)) as original,
            closing(sqlite3.connect(source.with_suffix(f".{suffix}.sqlite3"))) as backup,
        ):
            original.backup(backup)
    with engine.begin() as connection:
        connection.exec_driver_sql("BEGIN IMMEDIATE")
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
