"""
Database setup for a hosted deployment (Render, EC2, etc.).

First run: creates the tables from database/schema.sql and loads the starter
data from database/seed.sql, skipping the psql-only lines (\\connect, \\set,
\\echo) and the DROP/CREATE DATABASE step, which hosted databases don't allow.

Later runs: the tables already exist, so it only makes sure the flavors table
has the image_filename column and fills in any missing image file names from
seed.sql. This lets an older database pick up the flavor images.

Safe to run on every deploy.

    python deploy_init.py
"""

import re
from pathlib import Path

from sqlalchemy import text

from database import engine

DB_DIR = Path(__file__).with_name("database")

# Matches a seed row such as ('PS-001', ..., '01 Vanilla Dream.png')
SEED_IMAGE_ROW = re.compile(r"\('(PS-\d+)'.*'([^']+\.(?:png|jpe?g|webp))'\)")


def strip_psql_commands(sql: str) -> str:
    return "\n".join(
        line for line in sql.splitlines() if not line.lstrip().startswith("\\")
    )


def create_tables_and_seed() -> None:
    schema = (DB_DIR / "schema.sql").read_text()
    # Keep only the table definitions between BEGIN; and COMMIT;
    schema_body = schema[schema.index("BEGIN;") + len("BEGIN;"): schema.rindex("COMMIT;")]

    seed = strip_psql_commands((DB_DIR / "seed.sql").read_text())
    # Remove the outer transaction lines; the connection below provides one.
    seed_body = seed.replace("BEGIN;", "", 1)
    seed_body = seed_body[: seed_body.rindex("COMMIT;")]

    raw = engine.raw_connection()
    try:
        with raw.cursor() as cursor:
            cursor.execute(schema_body)
            cursor.execute(seed_body)
        raw.commit()
    finally:
        raw.close()

    print("Database tables created and starter data loaded.")


def add_missing_flavor_images() -> None:
    seed = (DB_DIR / "seed.sql").read_text()
    images = SEED_IMAGE_ROW.findall(seed)

    with engine.begin() as connection:
        connection.execute(text(
            "ALTER TABLE public.flavors ADD COLUMN IF NOT EXISTS image_filename VARCHAR(255)"
        ))
        updated = 0
        for flavor_id, filename in images:
            result = connection.execute(
                text(
                    "UPDATE public.flavors SET image_filename = :filename "
                    "WHERE flavor_id = :flavor_id AND image_filename IS NULL"
                ),
                {"filename": filename, "flavor_id": flavor_id},
            )
            updated += result.rowcount

    print(f"Tables already exist; filled in {updated} missing flavor image name(s).")


def main() -> None:
    with engine.connect() as connection:
        exists = connection.execute(
            text("SELECT to_regclass('public.customer_info')")
        ).scalar()

    if exists:
        add_missing_flavor_images()
    else:
        create_tables_and_seed()


if __name__ == "__main__":
    main()
