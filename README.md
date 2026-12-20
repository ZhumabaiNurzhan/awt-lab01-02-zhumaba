# Course Catalog

Course Catalog is a learning platform for browsing courses, enrolling, watching lessons and tracking progress. It combines a Next.js 16 frontend, a FastAPI REST and GraphQL API, PostgreSQL, local video streaming and an optional AI course assistant.

## Run with Docker Compose

From a clean clone, run these commands from the repository folder:

```powershell
git clone <repository-url>
Copy-Item .env.example .env
docker compose up --build --wait
```

The site is at http://localhost:3000 and the API documentation is at http://localhost:8000/docs in development mode. The Compose startup applies Alembic migrations and idempotently seeds the catalog, lesson clips, local demo accounts and enrollments. The database and videos use named volumes.

Local demo sign-ins:

| Role | E-mail | Password |
| --- | --- | --- |
| Administrator | admin@example.com | admin-demo-password |
| Student | aigerim@example.com | aigerim-demo-pass |
| Student | daniyar@example.com | daniyar-demo-pass |
| Student | asel@example.com | asel-demo-password |

These accounts are created only when `ENV=development`. Production startup does not seed demo users; it creates the first administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

Before a public deployment, set a unique PostgreSQL password, a random `SECRET_KEY` with at least 32 characters, `ENV=production`, `FRONTEND_ORIGIN`, `SITE_URL`, and an HTTPS `NEXT_PUBLIC_WS_URL`. Configure persistent storage for PostgreSQL and videos. Do not commit `.env` or put secrets in `NEXT_PUBLIC_*` values. The OpenAI key is optional; mock AI mode works without it.

## Run without Docker

Use a local PostgreSQL database and a private `course-catalog-api/.env` created from `course-catalog-api/.env.example`. In that folder, activate `.venv`, install `requirements.txt`, then run:

```powershell
alembic upgrade head
python seed_catalog.py
python seed_lessons.py
python reindex.py
python seed_demo.py
fastapi dev main.py
```

In the repository root, set `API_URL=http://localhost:8000`, `SITE_URL=http://localhost:3000`, and `NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws` in `.env.local`, then run `npm ci` and `npm run dev`.

## Verify

Run `npm run lint` and `npm run build` in the repository root. With a running local stack, install `requirements-check.txt` and run `python check_all.py` twice. In the API folder, run `alembic check` and `python -m compileall -q .`.

The acceptance script now includes checks for the catalog, auth and access, admin CRUD, video upload and Range, progress, GraphQL, AI, WebSocket, security headers and frontend routes. It has not yet been run against the final integrated stack.

## Project status

The local implementation includes registration, role and owner checks, course/lesson administration, protected video upload and range streaming, progress, ticket-based live counters, catalog filters and mock AI with an optional OpenAI provider. Public deployment and end-to-end acceptance remain unverified. See [docs/CONTINUE.md](docs/CONTINUE.md) for the handoff.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PROPOSAL.md](docs/PROPOSAL.md), [docs/DEMO.md](docs/DEMO.md), [docs/AI_USE.md](docs/AI_USE.md), and [docs/TEAM.md](docs/TEAM.md). The team must replace the placeholders in `docs/TEAM.md` with actual names, roles and reviewed pull requests.
