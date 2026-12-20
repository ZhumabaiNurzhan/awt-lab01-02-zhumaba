# Final project status

Project: `C:\Users\freef\course-catalog`. The final-project changes are committed locally on `main`. GitHub rejected the push because the configured personal access token lacks the `workflow` scope required for `.github/workflows/ci.yml`.

## Implemented in the working tree

- Catalog search, filters, sorting, pagination, totals and course lesson/enrollment/duration counts.
- Student registration with normalized e-mail, 15–128 character password validation, Argon2id, and an atomic account/profile insert. Login has a five-failure/15-minute per-email limit.
- Server-side owner/admin checks across REST and GraphQL, protected like/enroll/cancel flows, GraphQL progress and batched catalog/progress fields, and Problem Details validation responses.
- Admin course and lesson CRUD in REST and `/admin/courses`, with protected Next.js proxies.
- Lesson/progress/embedding migrations, repeatable 12-course/9-lesson data, mock vector indexing, lesson access rules and progress marks.
- Chunked-size-checked video upload, MP4/WebM signature validation, random file names, rollback cleanup and HTTP byte-range playback through an authenticated Next.js proxy.
- One-use 60-second WebSocket tickets, exact Origin checks and live likes/enrollment counters. The browser never receives a JWT.
- Mock plus OpenAI and Gemini AI providers, source-based catalog answers, recommendation validation/retry, combined 10-per-minute request limit, embedding refresh and safe provider errors. Gemini live question and recommendation requests were verified in Docker and through the browser.
- Per-request CSP nonce, CSP/security headers, restricted CORS, production mode with hidden docs/introspection and environment-created administrator.
- Compose and expanded CI workflow. `check_all.py` now contains catalog, auth/access, administration, lesson/video/range/progress, GraphQL, AI, WebSocket and frontend checks; it creates a unique temporary course and attempts cleanup.

## Checks run

- `npm run lint` and `npm run build` passed with Next.js 16.5.3.
- `pip-audit -r requirements.txt` and `npm audit --omit=dev` reported no known vulnerabilities.
- API compilation/import and OpenAPI route generation passed; Alembic reported no pending model changes.
- `check_all.py` passed **135 of 135 checks** against the local API, PostgreSQL and Next.js development server. This included authentication, access rules, admin CRUD, video upload/ranges, GraphQL batching, AI mock mode, WebSocket updates and browser security headers.
- The test created uniquely named student accounts in the local database. It removed its temporary course, lesson, enrollments and uploaded test video. Existing seeded demo accounts and course data were left in place.
- `docker compose up -d --build --wait` now succeeds. The browser and API are reachable at localhost; Gemini live answer and recommendation requests succeeded. The web container needs port 3000 free before Compose startup.
- `npm run lint` passed after the latest Gemini changes. The full `check_all.py` suite and GitHub Actions have not been rerun against this final integrated Compose stack.

## Remaining before submission

1. Run `python check_all.py` twice against the integrated Compose stack and `docker compose exec api alembic check`; then run the GitHub Actions workflow.
2. Confirm that the earlier API key pasted into chat has been revoked. Keep the replacement key only in the ignored local `.env`.
3. Deploy to a public HTTPS host and configure production origins, WebSocket URL, persistent database/video storage and administrator credentials. No deployment host or account was provided.
4. Fill real names, responsibilities and reviewed PR links in `docs/TEAM.md`; the current table has placeholders because no team details were supplied.
5. Review the semantic-search threshold claims with your team, add the missing `workflow` scope to the GitHub credential, and push the committed `main` branch.

## Local next steps

1. Confirm the exposed earlier key is revoked. Keep the currently configured replacement out of Git and chat.
2. With port 3000 available, run `docker compose up -d --build --wait` from the project root.
3. Run `python check_all.py` from the project root twice, then `docker compose exec api alembic check`.
4. Fill the team table, review the design claims, and push `main` after GitHub accepts a credential with the required `workflow` scope.
