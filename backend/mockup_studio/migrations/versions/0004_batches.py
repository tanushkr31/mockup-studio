from alembic import op

revision = "0004_batches"
down_revision = "0003_templates"


def upgrade():
    op.execute("""CREATE TABLE jobs (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, state TEXT NOT NULL,
        created REAL NOT NULL, request_hash TEXT NOT NULL, total INTEGER NOT NULL,
        done INTEGER NOT NULL DEFAULT 0, seconds REAL NOT NULL DEFAULT 0, error TEXT
    )""")
    op.execute("""CREATE TABLE job_items (
        job TEXT REFERENCES jobs(id), idx INTEGER, name TEXT NOT NULL, recipe TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'queued', attempts INTEGER NOT NULL DEFAULT 0, digest TEXT,
        PRIMARY KEY(job, idx), UNIQUE(job, name COLLATE NOCASE)
    )""")
    op.execute("CREATE INDEX ix_job_work ON job_items(job, state, idx)")
    op.execute("CREATE TABLE job_clock (seq INTEGER NOT NULL)")
    op.execute("INSERT INTO job_clock VALUES (0)")
    for action in ("INSERT", "UPDATE"):
        op.execute(f"""CREATE TRIGGER clock_{action} AFTER {action} ON jobs
                    BEGIN UPDATE job_clock SET seq=seq+1; END""")


def downgrade():
    op.drop_table("job_items")
    op.drop_table("jobs")
    op.drop_table("job_clock")
