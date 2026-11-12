# Course Catalog API (Lab 4)

A small FastAPI service with Pydantic validation, course lookup, filtering, sorting, and pagination.

## Run locally

From the repository root:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Interactive API docs: http://127.0.0.1:8000/docs

## Endpoints

- `GET /` — health message.
- `GET /courses` — list courses. Supports `search`, `sortBy` (`id`, `title`, `credits`, `likes`), `order` (`asc` or `desc`), `limit` (1–100), and `offset` (0 or greater).
- `GET /courses/{course_id}` — course by numeric ID; returns HTTP 404 when missing.

Example:

```bash
curl "http://127.0.0.1:8000/courses?search=backend&sortBy=title&order=asc&limit=5&offset=0"
curl "http://127.0.0.1:8000/courses/2"
```

The response uses the `isElective` JSON field to align with the frontend contract. Data is currently held in memory for this lab.


## Lab 7: SQLAlchemy and Alembic

The separate Lab 7 implementation is in [lab7/README.md](lab7/README.md). It uses SQLAlchemy models and Alembic migrations while preserving the Lab 4 API above. To run Lab 7, enter `backend/lab7` and follow its README.
