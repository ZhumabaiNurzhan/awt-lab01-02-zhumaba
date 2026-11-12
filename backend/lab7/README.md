# Lab 7 — SQLAlchemy Models and Alembic Migrations

Backend for the course catalog, moved from in-memory lists to PostgreSQL through SQLAlchemy 2.x. The frontend does not need changes.

## How to run

1. Start PostgreSQL and make sure database `course_catalog` and role `catalog_app` exist (from Lab 6).
2. In PowerShell, open this folder and activate the environment:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

3. Edit `.env` and enter the real password for `catalog_app` in `DATABASE_URL`. Never commit `.env`.
4. Run `python check_db.py` to confirm the connection.
5. On the Lab 6 database that already contains its schema, record the baseline and apply Lab 7's migration:

   ```powershell
   alembic stamp 0001
   alembic upgrade head
   alembic current
   alembic check
   ```

   The initial migration describes the Lab 6 tables. `stamp 0001` records that baseline without creating duplicate tables. Migration 0002 adds and fills `courses.level`.
6. Load the demo dataset only if you want to reset all data:

   ```powershell
   psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f seed.sql
   ```

   **This truncates and reloads the three tables.** It resets likes, enrollments, students, and identity values.
7. Start the API with `uvicorn main:app --reload`; open `http://127.0.0.1:8000/docs`.

## API changes

- `GET /courses`: SQL filtering, popular/title ordering, pagination, optional `is_elective` and `level` filters.
- `GET /courses/{course_id}` and `POST /courses/{course_id}/like`.
- `POST /students`, `POST /enrollments`, `GET /enrollments`.
- `GET /stats/courses`: counts include courses with zero enrollments.
- Database uniqueness and foreign-key failures map to HTTP 409/404; short student names are rejected with 422.

## Models and migration decisions

- The ORM maps the existing Lab 6 names and constraints, including identity columns and the `enrollments_student_id_idx` index.
- Course levels are backfilled before the column becomes required: electives get `beginner`; other courses get `intermediate`.
- `passive_deletes=True` lets PostgreSQL apply `ON DELETE CASCADE` for student enrollments.
- Like increments use `UPDATE ... likes = likes + 1` so concurrent requests do not overwrite each other.

## Experiment log / defense notes

Run these against a disposable database or restore the altered value immediately. `alembic check` should return clean after each restoration.

1. **Schema drift — dropped NOT NULL:** `ALTER TABLE courses ALTER COLUMN title DROP NOT NULL;` makes `alembic check` report a mismatch. Restore with `ALTER TABLE courses ALTER COLUMN title SET NOT NULL;`.
2. **Schema drift — type:** change `courses.title` to `varchar(100)` and check; restore it to `text`.
3. **Non-null add on populated table:** adding `level text NOT NULL` fails while existing rows lack a value; the three-step 0002 migration succeeds.
4. **Missing model import:** temporarily remove `import orm_models` from `migrations/env.py`; autogenerate then proposes dropping tables. Do not apply that revision; restore the import and discard the generated file.
5. **Model-only column:** temporarily add a `phone` mapped column to `Student`; `alembic check` reports the missing database column. Remove the field.
6. **Multiple heads:** create two disposable revisions from 0002; `alembic upgrade head` requires a merge revision. Remove experiment branches afterward; final history has one head.
7. **CHECK constraint blind spot:** SQLAlchemy autogenerate/check does not reliably detect CHECK constraint drift. Write the `courses_level_check` migration explicitly with `op.create_check_constraint` and prove invalid levels are rejected; then remove the experimental migration and model constraint.
8. **Column rename:** autogenerate sees a drop plus add (risking data loss). Hand-write `op.alter_column(..., new_column_name="summary")` and verify the row values remain. Run on a throwaway table/database.
9. **N+1:** `python try_n_plus_1.py` counts SQL statements for lazy loading and `selectinload`.
10. **Lost update:** `python try_lost_update.py` simulates two sessions reading the same likes value. Instance mutation overwrites a concurrent increment; a SQL expression increment preserves both.
11. **Delete cascade:** `python try_delete.py` removes seeded student 3; PostgreSQL cascades its enrollment because the relationship uses `passive_deletes=True`. Reload the seed afterward.

The destructive schema experiments and concurrent-session demonstrations are provided as reproducible defense procedures. Run them only on a disposable database or restore from `seed.sql` before continuing.

For safe demonstrations of CHECK enforcement and rename data preservation, run `python try_migration_experiments.py`. It uses temporary PostgreSQL tables inside one transaction and rolls everything back.

## Migration self-check

Expected final state: `alembic heads` prints only `0002`; `alembic current` prints `0002`; `alembic check` reports no new upgrade operations. The clean-start path from an empty database is `alembic upgrade head`, then `psql ... -f seed.sql`. The main Lab 6 database instead uses the baseline stamping sequence above.
