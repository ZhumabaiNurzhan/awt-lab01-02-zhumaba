# Lab 8 — GraphQL Alongside REST

This lab adds a GraphQL API beside the existing FastAPI REST API for the Course Catalog. Both interfaces use the same SQLAlchemy models and service functions.

## 1. How to run

Requirements: Python 3.11+, PostgreSQL, and the Lab 7 database configuration.

Open `backend/lab8` from the GitHub checkout (or open the local `course-catalog-api` folder) in PowerShell, then run:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `DATABASE_URL` in the local `.env` to the PostgreSQL connection string. Keep `.env` private. Prepare the schema and seed data:

```powershell
alembic upgrade head
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f seed.sql
```

Start the API with `fastapi dev main.py`. REST docs are at `http://localhost:8000/docs`; GraphiQL is at `http://localhost:8000/graphql`. Check the schema with `python check_models.py` and `alembic check`. For a clean, newly created database, create the database and role first, then run migrations and `seed.sql`; do not use `alembic stamp` on a fresh database.

## 2. API changes

- `services.py` contains shared student creation, enrollment, likes, and database constraint translation. REST and GraphQL call the same service functions.
- `problem.py` converts service and HTTP errors to RFC 9457 Problem Details for REST. Input validation still uses FastAPI's normal 422 response.
- `graphql_api.py` defines Course, Student, Enrollment, queries, and mutations. The request context owns a database session and fresh DataLoaders.
- `counter.py` counts SQL statements for each request and returns the count in `X-SQL-Queries`.
- GraphQL includes depth and alias limits, bounded list limits, friendly numeric ID validation, masked unexpected errors, and configurable introspection (`GRAPHQL_INTROSPECTION`).
- REST adds `GET /students/{id}` and `GET /students/{id}/enrollments`. The existing course routes remain available.
- Frontend pages `/my-courses-rest` and `/my-courses` display the same student data through REST and GraphQL.

## 3. Example GraphQL operations

Fetch a student's courses with one request:

```graphql
query MyCourses($id: ID!) {
  student(id: $id) {
    name
    enrollments {
      id
      course { title credits level }
    }
  }
}
```

Variables: `{"id":"2"}`. Enroll a student:

```graphql
mutation Enroll($input: EnrollInput!) {
  enroll(input: $input) {
    enrollment { id course { title } }
    userErrors { field message code }
  }
}
```

Variables: `{"input":{"studentId":2,"courseId":"api-design"}}`. Expected business errors are returned in `userErrors`, so clients can distinguish them from unexpected server failures. `likeCourse(id)` follows the same payload pattern.

## 4. REST and GraphQL comparison

Measured locally for student 2 and the seeded database; byte sizes vary slightly with response formatting.

| Interface | HTTP requests | Network rounds | Response bytes | SQL statements |
| --- | ---: | ---: | ---: | ---: |
| REST | 5 | 2 | 1,145 | 5 |
| GraphQL | 1 | 1 | 339 | 3 |

The GraphQL response nests the requested course fields and uses DataLoaders to batch related-object lookups. The counter is per HTTP request, so REST's SQL total is the sum of all five response headers.

## 5. Experiment log

1. **GraphQL naming:** `is_elective` is rejected; the schema exposes `isElective`. GraphQL fields and arguments follow the schema's camelCase names.
2. **Non-null propagation:** making `Query.course` non-null causes a missing course to null the root `data`; keeping it nullable confines the missing value to that field. The test also showed why unexpected errors should be masked in production.
3. **Mutation over GET:** GraphQL rejects a mutation sent with GET (HTTP 400); the course likes value did not change.
4. **N+1 growth:** before DataLoaders, 3 students produced 7 SQL statements; 20 students produced 27 for `students → enrollments → course`. For `enrollments → course, student`, counts were 7 and 24. The nested related-object queries grew with the number of rows.
5. **Broken DataLoader:** returning rows in an order different from the input keys raised a result-count error for one field and silently assigned incorrect courses to some enrollments in another. The loader now maps rows by key and emits results in requested key order.
6. **Dangerous queries and inputs:** before protections, deep and aliased requests ran; invalid limits and IDs leaked database/Python messages; introspection was available; an alias flood changed likes. Protections now reject depth over 5, more than 10 aliases, limits outside 1–100, and invalid IDs, while masking unexpected errors. The alias flood now executes zero SQL statements.
7. **Introspection setting:** with `GRAPHQL_INTROSPECTION=false`, schema introspection is rejected while ordinary GraphQL queries continue to work.
8. **Frontend error handling:** `gql()` checks GraphQL's `errors` array even when HTTP status is 200 and raises a useful client error. Without this check, an error response with null `data` can appear as a successful fetch and fail later during rendering.

After each mutating experiment the database was returned to its seeded state.

## 6. Design decisions

1. **Shared service layer:** business rules live in one place, so REST and GraphQL have consistent validation and transaction behavior.
2. **Request-scoped DataLoaders:** each HTTP request gets its own loader and database session, avoiding stale cross-request caching. Batch results are explicitly reordered to match requested keys.
3. **Explicit API error formats:** REST uses Problem Details; GraphQL returns `userErrors` for expected business failures and masks unexpected exceptions. This keeps internal SQL details out of client responses while preserving actionable validation messages.
