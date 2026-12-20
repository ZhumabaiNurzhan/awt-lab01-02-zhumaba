# course-catalog-db

PostgreSQL database schema for the course catalog (Lab 6, Advanced Web Technologies). The repository creates the normalized catalog, loads six courses, three students, and six enrollments, and includes SQL for the catalog API routes. PostgreSQL 16 or newer and `psql` are required. Lab 6 connects to PostgreSQL directly; it does not connect the Next.js or FastAPI projects to the database yet.

## Requirements

- PostgreSQL 16 or newer with the server running
- `psql` client
- PowerShell or a terminal

Check the client with `psql --version`. On Windows, PostgreSQL's installer includes the server and `psql`. The server service should be running (for example, `postgresql-x64-18`).

## First-time setup

Open PowerShell as a PostgreSQL administrator. If `psql` is on PATH:

```powershell
psql -U postgres
```

At the `postgres=#` prompt, create the application role and the three lab databases. The sample password is only for this exercise:

```sql
CREATE ROLE catalog_app LOGIN PASSWORD 'change-me';
CREATE DATABASE course_catalog OWNER catalog_app;
CREATE DATABASE idx_demo OWNER catalog_app;
CREATE DATABASE norm_demo OWNER catalog_app;
\q
```

If you already created these, skip this step. In Windows SQL Shell (psql), choose the `postgres` user and enter its password instead. If `psql` is not found, add the PostgreSQL `bin` directory to PATH, such as `C:\Program Files\PostgreSQL\18\bin`.

## Create and load the main database

In PowerShell, go to this folder (the folder containing `schema.sql`):

```powershell
cd C:\Users\<your-user>\course-catalog\course-catalog-db
$env:PGPASSWORD = 'change-me'
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f schema.sql
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f seed.sql
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f queries.sql
```

`schema.sql` drops and recreates the three tables, so running it deletes their current data. Run `seed.sql` once after it. `queries.sql` demonstrates eight read/write query patterns; its writes are rolled back, so they do not change the sample data. Verify the loaded row counts:

```powershell
psql -h localhost -U catalog_app -d course_catalog -c "SELECT (SELECT count(*) FROM courses) AS courses, (SELECT count(*) FROM students) AS students, (SELECT count(*) FROM enrollments) AS enrollments;"
```

Expected counts: 6 courses, 3 students, 6 enrollments. To explore interactively, run `psql -h localhost -U catalog_app -d course_catalog`, then use `\dt`, `\d enrollments`, `\i queries.sql`, and `\q`.

## Schema and relationships

```mermaid
erDiagram
    COURSES ||--o{ ENROLLMENTS : "course enrollments"
    STUDENTS ||--o{ ENROLLMENTS : "student enrollments"
    COURSES {
        text id PK "course slug"
        text title
        text description
        integer credits
        boolean is_elective
        integer likes
    }
    STUDENTS {
        bigint id PK
        text name
        text email UK
    }
    ENROLLMENTS {
        bigint id PK
        text course_id FK
        bigint student_id FK
        timestamptz enrolled_at
    }
```

Each enrollment references one course and one student. Courses and students have a many-to-many relationship through `enrollments`, which also records when enrollment occurred.

## Design decisions

- `courses.id` is the readable slug already used in URLs. A slug change requires changing its references; text keys are also larger than numeric keys. `students.id` is a generated `bigint` because names and emails can change and are not stable identifiers; generated numbers are unique but need not be gap-free.
- Deleting a course with enrollments is restricted so course history is not removed silently. Deleting a student cascades to their enrollments because those rows have no meaning without the student.
- `timestamptz` records an absolute moment and displays it in the session time zone. `text` avoids arbitrary string length limits; explicit `CHECK` rules express actual domain requirements.

## Constraint experiments

The violations were checked with `\set VERBOSITY verbose` on PostgreSQL 18.6. Constraint names and SQLSTATE codes are the useful fields to inspect; wording varies by server version.

| Violation | SQLSTATE | Constraint / field | API response mapping |
|---|---:|---|---|
| NULL in `courses.title` | 23502 | `NOT NULL`, column `title` | 422 for invalid input; 500 if API validation incorrectly lets it through |
| `courses.credits = 0` | 23514 | `courses_credits_check` | 422 |
| `courses.likes = -1` | 23514 | `courses_likes_check` | 500, since this counter is changed by application logic |
| One-letter student name | 23514 | `students_name_check` | 422 |
| Duplicate student email | 23505 | `students_email_key` | 409 Conflict |
| Duplicate course id | 23505 | `courses_pkey` | 409 Conflict |
| Duplicate course/student enrollment | 23505 | `enrollments_course_id_student_id_key` | 409 Conflict |
| Enrollment references missing course | 23503 | `enrollments_course_id_fkey` | 404: course not found |
| Enrollment references missing student | 23503 | `enrollments_student_id_fkey` | 404: student not found |
| Delete course that has enrollments | 23001 | `enrollments_course_id_fkey` (`RESTRICT`) | 409 Conflict |
| Delete a student with enrollments | no error | `ON DELETE CASCADE` | Enrollment rows are removed along with the student |

An explicit value for `students.id` is rejected with SQLSTATE `428C9` because it is `GENERATED ALWAYS AS IDENTITY`. That would indicate an application bug, not invalid user input.

Database constraints still matter when an API uses Pydantic: imports, migrations, administrators, other services, or buggy future code may write directly to the database. The database is the final validation layer for every writer. Applications should map errors by SQLSTATE and constraint name instead of matching translated error text.

## Index experiment

The main schema has an index on `enrollments.student_id`, since PostgreSQL does not automatically index the referencing side of a foreign key. The unique pair index `(course_id, student_id)` supports lookups by `course_id` (its first column), but not efficiently by `student_id` alone.

To reproduce the experiment safely in the disposable `idx_demo` database, run these commands from this folder. `schema.sql` creates clean tables and includes the index; drop that index temporarily to capture the “before” plan, then recreate it for the “after” plan:

```powershell
psql -h localhost -U catalog_app -d idx_demo -v ON_ERROR_STOP=1 -f schema.sql
psql -h localhost -U catalog_app -d idx_demo -v ON_ERROR_STOP=1 -f experiments/idx_data.sql
psql -h localhost -U catalog_app -d idx_demo -c "DROP INDEX enrollments_student_id_idx; ANALYZE enrollments; EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM enrollments WHERE student_id = 777;"
psql -h localhost -U catalog_app -d idx_demo -c "CREATE INDEX enrollments_student_id_idx ON enrollments (student_id); ANALYZE enrollments; EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM enrollments WHERE student_id = 777;"
```

`experiments/idx_data.sql` inserts 500 courses, 20,000 students, and 50,000 enrollments. In one run on PostgreSQL 18.6, the lookup changed from a sequential scan to a bitmap index scan plus bitmap heap scan. Costs were `0.00..1042.00` before and `4.31..15.59` after; execution time was about 5.763 ms before and 0.147 ms after (one local run, so timings vary). The before plan filtered 49,997 rows; the after plan found three matching rows through the index.

Three useful plans to inspect after loading the data and restoring the index:

```sql
EXPLAIN SELECT * FROM students WHERE email = 'student777@example.com';
EXPLAIN SELECT * FROM enrollments WHERE course_id = 'course-7';
EXPLAIN SELECT * FROM enrollments WHERE student_id = 777;
```

The email lookup uses the unique index on `students.email`. The course lookup can use the unique index beginning with `course_id`. The student lookup uses `enrollments_student_id_idx`. A small table may still use a sequential scan because the planner estimates that reading the table costs less than using an index. The index also helps find enrollments during a student delete and helps joins starting from students.

## Transaction experiment

A transaction groups the student insert and enrollment insert into one operation. When the enrollment insert references a nonexistent course, PostgreSQL marks the transaction as failed; after `ROLLBACK`, the student insert is gone too. Without the transaction, the first insert would remain and leave a student with no enrollment. Sequences can still advance on a rolled-back insert, so generated IDs can have gaps.

In the successful two-window variant, Window A inserts the student and enrollment but does not commit. Window B sees zero rows for that student. After Window A runs `COMMIT`, Window B sees the student and enrollment together (the default `read committed` isolation level).

## Bonus experiments

The assignment lists three optional bonus tasks. All three are included below and can be repeated safely. The normalization scripts use the disposable `norm_demo` database. The lost-update script uses transactions that roll back, and the SQL-injection example only reads data.

### 1. Normalization anomalies

`experiments/norm_demo.sql` creates a flat `registrations` table with the six sample enrollments. Run the flat-table setup and the three anomaly demonstrations:

```powershell
psql -h localhost -U catalog_app -d norm_demo -v ON_ERROR_STOP=1 -f experiments/norm_demo.sql
psql -h localhost -U catalog_app -d norm_demo -v ON_ERROR_STOP=1 -f experiments/norm_anomalies.sql
```

The update anomaly is that the same course title appears in several rows, so changing only one creates contradictory titles. The delete anomaly is that deleting Daniyar's only `backend-fastapi` enrollment also removes the only copy of that course's details. The insert anomaly is that adding `web-security` requires a row with no student because the flat table has nowhere else to store a course. Each demonstration rolls back.

To move the six rows into the normalized schema in the same throwaway database, run:

```powershell
psql -h localhost -U catalog_app -d norm_demo -v ON_ERROR_STOP=1 -f schema.sql
psql -h localhost -U catalog_app -d norm_demo -v ON_ERROR_STOP=1 -f experiments/norm_migrate.sql
```

The normalized tables contain 3 students, 3 courses represented in the registrations, and 6 enrollments. Unlike the flat table, `courses` can also hold courses with no enrollments; the main `course_catalog` schema contains all 6 courses. Splitting student, course, and enrollment facts removes the three anomalies because each fact is stored once and the junction table only stores relationships.

### 2. Lost update and row locking

Run `experiments/lost_update.sql` against the clean main database:

```powershell
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f experiments/lost_update.sql
```

The first transaction saves the same starting value twice before writing. Both simulated clients write `starting value + 1`, so the result increases only once: one update is lost. The second transaction uses `likes = likes + 1` twice inside PostgreSQL, so the returned values increase twice. Both transactions roll back, preserving the original counter.

For the row-lock demonstration, open two psql windows on `course_catalog`. In Window A run `BEGIN;` and then `UPDATE courses SET likes = likes + 1 WHERE id = 'api-design' RETURNING likes;` without committing. In Window B run the same `UPDATE`; it waits for the row lock. Commit Window A, and Window B completes using the new value. Its result is 13 if the original value was 11. Finish by restoring the sample value with `UPDATE courses SET likes = 11 WHERE id = 'api-design';`.

### 3. SQL injection and parameters

Run the read-only example:

```powershell
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f experiments/sql_injection.sql
```

The interpolated input `x' OR '1'='1` turns the unsafe condition true and returns every course. `PREPARE` and `EXECUTE` pass that same text as one parameter value, so it matches no course; a normal parameter such as `api-design` still returns one course. Parameterized queries are safe here because the database treats supplied input as data, not as part of the SQL syntax.

## Self-review

| Checklist | Result |
|---|---|
| Keys | Every table has a primary key; enrollments reference both parent tables |
| Types | Generated `bigint` identifiers, `timestamptz`, integer counters, and text strings |
| Required values | Required columns use `NOT NULL`; defaults are defined for elective, likes, and enrollment time |
| Constraints | Positive credits, nonnegative likes, minimum name length, unique email, unique enrollment pair, and email format |
| Deletion | `RESTRICT` protects course history; `CASCADE` removes enrollments for a deleted student |
| Normalization | Each fact is stored once; the many-to-many relationship uses a junction table |
| Indexes | Primary and unique keys plus an index on `enrollments.student_id` |

## Submission

The lab is submitted as its own `course-catalog-db` GitHub repository, separate from the Next.js and FastAPI repositories. The assignment asks for at least six meaningful commits. After creating an empty GitHub repository, set it as `origin`, then push the `main` branch. Do not commit real database passwords in an actual project.
