# Course Catalog — Advanced Web Technologies

**Student:** Zhumabay Nurzhan  
**Group:** IT3-2301  
**Project:** Course Catalog (Labs 1–6)

A course catalog built with Next.js 16, React, TypeScript, Tailwind CSS, and shadcn/ui. The repository includes the frontend, a FastAPI backend for Labs 4–5, and a PostgreSQL schema for Lab 6.

## Labs included

- **Labs 1–2 — Next.js and styling:** App Router pages, dynamic course details, Tailwind CSS, shadcn/ui components, client-side search, and theme toggle.
- **Lab 3 — UI loading states:** Responsive course-grid skeletons in `app/courses/loading.tsx`.
- **Lab 4 — REST API:** Pydantic `Course` model, list/detail endpoints, 404 handling, filtering, sorting, and pagination in `backend/main.py`.
- **Lab 5 — Frontend/backend contract:** Typed API client in `lib/api.ts`, configurable FastAPI CORS, and the `EnrollForm` component backed by `POST /enrollments`.
- **Lab 6 — PostgreSQL:** Tables, foreign keys, delete/update rules, constraints, indexes, joins, aggregate queries, and a transaction example in `database/schema.sql`.

## Run the frontend

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Run the FastAPI backend

Requirements: Python 3.10+.

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

The API runs at http://127.0.0.1:8000 and its interactive docs are at http://127.0.0.1:8000/docs.

Available endpoints:
- `GET /`
- `GET /courses?search=backend&sortBy=title&order=asc&limit=5&offset=0`
- `GET /courses/{course_id}`
- `POST /enrollments` with JSON body `{"studentName":"Nurzhan Example","email":"student@example.com","courseId":2}`

The default CORS allowlist permits `http://localhost:3000` and `http://127.0.0.1:3000`. Override it with a comma-separated `CORS_ORIGINS` environment variable. The frontend API client uses `NEXT_PUBLIC_API_BASE_URL`, defaulting to `http://127.0.0.1:8000`.

## Run the database script

Create a PostgreSQL database, then run:

```bash
psql -d course_catalog -f database/schema.sql
```

The SQL file creates `courses`, `students`, and `enrollments`, adds indexes and constraints, seeds example courses, and contains sample join/aggregate queries. Review the example IDs before running the commented transaction with real student/course IDs.

## Notes

- The FastAPI service currently uses in-memory course and enrollment data for the REST API labs; the PostgreSQL schema is provided separately for Lab 6.
- `EnrollForm` accepts a numeric API course ID. The existing catalog page uses slug-based local course IDs, so connect the form to a course only after mapping that course to its numeric API ID.
- The API helper is available for components that should call the backend. The existing catalog page still uses its current local course data source unless a component is explicitly switched to `lib/api.ts`.
- Run `npm run lint` and test both services locally before submitting.
