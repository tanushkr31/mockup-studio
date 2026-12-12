# ADR 0001 — Local persistence and migrations

Accepted for R0 · 2026-12-12

Use Python's bundled SQLite with WAL, foreign keys enabled and short transactions. Use SQLAlchemy Core for query and transaction handling and Alembic for reviewed, ordered migrations. Use Alembic's SQLite batch operations when a table change requires a rebuild. This keeps migration history in source control and lets T02 test upgrades independently of the API. [Alembic SQLite batch operations](https://alembic.sqlalchemy.org/en/latest/batch.html)

Default to `%LOCALAPPDATA%\MockupStudio\data` with a user-configurable local data root. Keep image bytes in content-addressed files, copy imports without modifying the original, and store asset IDs, hashes and relative paths in SQLite. Keep the selected output folder in local configuration. Finalize files by replacing a same-volume temporary file and reconcile partial work on restart.

Run migrations before serving API requests or starting workers. Back up existing databases with SQLite's backup interface before migration. T02 verifies empty and prior-revision databases, including preservation of existing records. T10 implements durable queue claims and recovery.
