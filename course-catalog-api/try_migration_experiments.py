"""Run reversible CHECK and column-rename demonstrations on temporary tables."""
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from db import engine

with engine.connect() as connection:
    transaction = connection.begin()
    try:
        connection.execute(text("CREATE TEMP TABLE lab7_check_demo (level text CONSTRAINT lab7_level_check CHECK (level IN ('beginner', 'intermediate', 'advanced'))) ON COMMIT DROP"))
        connection.execute(text("INSERT INTO lab7_check_demo VALUES ('beginner')"))
        try:
            with connection.begin_nested():
                connection.execute(text("INSERT INTO lab7_check_demo VALUES ('expert')"))
        except IntegrityError:
            print("CHECK demo: invalid level rejected")

        connection.execute(text("CREATE TEMP TABLE lab7_rename_demo (id integer PRIMARY KEY, description text) ON COMMIT DROP"))
        connection.execute(text("INSERT INTO lab7_rename_demo VALUES (1, 'kept data')"))
        connection.execute(text("ALTER TABLE lab7_rename_demo RENAME COLUMN description TO summary"))
        kept = connection.scalar(text("SELECT summary FROM lab7_rename_demo WHERE id = 1"))
        print(f"Rename demo: value after rename = {kept!r}")
    finally:
        transaction.rollback()
        print("Experiment transaction rolled back; no permanent schema changes.")
