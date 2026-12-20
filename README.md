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

The AI assistant runs in mock mode by default and needs no provider key. Mock mode is labelled in the interface and returns limited catalog hints. For complete answers grounded in the catalog, use Google AI Studio: set `AI_MODE=live`, `AI_PROVIDER=gemini`, and `GEMINI_API_KEY` in the root `.env` for Docker Compose. For direct API runs, put the same settings in `course-catalog-api/.env`. The assistant answers in the user's language, receives the full catalog for questions, and validates course references against real catalog IDs. The default Gemini model is `gemini-3.5-flash-lite`; the API falls back to `gemini-3.6-flash` if needed. OpenAI is also supported with `AI_PROVIDER=openai` and `OPENAI_API_KEY`. Never put provider keys in `NEXT_PUBLIC_*` variables or commit them.

Before a public deployment, set a unique PostgreSQL password, a random `SECRET_KEY` with at least 32 characters, `ENV=production`, `FRONTEND_ORIGIN`, `SITE_URL`, and an HTTPS `NEXT_PUBLIC_WS_URL`. Configure persistent storage for PostgreSQL and videos. Do not commit `.env` or put secrets in `NEXT_PUBLIC_*` values.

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

The local implementation includes registration, role and owner checks, course/lesson administration, protected video upload and range streaming, progress, ticket-based live counters, catalog filters, mock AI, and optional live OpenAI and Gemini providers. Gemini live answers and recommendations have been verified locally. Full integrated acceptance and public deployment remain pending. See [docs/CONTINUE.md](docs/CONTINUE.md) for the handoff.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PROPOSAL.md](docs/PROPOSAL.md), [docs/DEMO.md](docs/DEMO.md), and [docs/TEAM.md](docs/TEAM.md). The team must replace the placeholders in `docs/TEAM.md` with actual names, roles and reviewed pull requests.
