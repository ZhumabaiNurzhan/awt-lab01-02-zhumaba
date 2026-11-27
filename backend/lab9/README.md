# Lab 9 — Authentication and Access

## 1. How to run

Requirements: Python 3.11+, PostgreSQL, Node.js (for the Next.js sign-in pages), and the Lab 7/8 project.

From the API folder in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `DATABASE_URL` in the private `.env`. Generate a random 256-bit signing key and put it in `SECRET_KEY` (do not commit this file):

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
alembic upgrade head
```

For a fresh disposable lab database only, load course data and create demo accounts:

```powershell
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f seed.sql
python seed_users.py
```

`seed.sql` resets the training dataset, including enrollments; don't run it against data you want to keep. Start the API with `fastapi dev main.py`. Open `http://localhost:8000/docs`, `http://localhost:8000/graphql`, and `http://localhost:8000/health`. Demo credentials are listed in `seed_users.py`; use them only in the local lab. At the Next.js project root, set `API_URL=http://localhost:8000` in `.env.local`, then start the frontend with `npm run dev` and sign in at `http://localhost:3000/login`. Checks include `python check_users.py`, `python try_auth.py`, `python try_tokens.py`, `python try_access.py`, `python try_graphql_access.py`, `python scan_routes.py`, and `python scan_graphql.py`.

## 2. API changes

- `models.py` adds `users`: unique email, Argon2id password hash, role constrained to `student|admin`, and nullable unique `student_id` referencing students with `ON DELETE SET NULL`.
- Alembic revision `0003_create_users` creates the table; `alembic upgrade head` applies it without replacing existing course data.
- `security.py` hashes/verifies passwords and signs 15-minute HS256 JWTs containing `sub`, `iss`, `iat`, and `exp`. Validation enforces the signature, algorithm, issuer, expiry, and required `sub`/`iss`/`exp` claims. `SECRET_KEY` must be at least 32 characters.
- `POST /auth/login` accepts OAuth2 form fields `username` (email) and `password`; success returns a bearer token. Unknown email and wrong password use the same generic error. `GET /me` returns the authenticated user's safe profile.
- REST authorization: `GET /enrollments` is admin-only. A student may enroll themself; only an admin may enroll another student. Authentication failures use 401 with `WWW-Authenticate: Bearer`; authorization denials use 403.
- GraphQL context reads an optional bearer token. `me` requires authentication, `students` requires admin, and `Student.email` is nullable and only available to the student themself or an admin. Other Lab 8 operations remain open as the rubric specifies.
- Next.js login Server Action calls the API and stores the JWT in an httpOnly, secure-in-production, sameSite=lax cookie. The account DAL verifies it with `GET /me`. Logout deletes the cookie. `proxy.ts` checks cookie presence for a quick redirect; API verification remains the authorization check.
- Files stay in the expected framework locations. Moving scripts or modules into arbitrary folders would break imports and assignment commands, so related Lab 9 scripts remain together at the API root.

## 3. Access matrix

| Request | Anonymous | Student (self) | Student (other) | Admin |
| --- | ---: | ---: | ---: | ---: |
| `GET /courses` | 200 | 200 | 200 | 200 |
| `GET /me` | 401 | 200 | 200 | 200 |
| `GET /enrollments` | 401 | 403 | 403 | 200 |
| `POST /enrollments` for own student ID | 401 | 201* | 201* | 201* |
| `POST /enrollments` for another student ID | 401 | 403 | 403 | 201* |

*Assuming course/student exist and enrollment is not already present. Business conflicts remain handled by the shared service layer.

### Unauthenticated routes and GraphQL surfaces (16 open spots)

| Surface | Decision | Reason / follow-up |
| --- | --- | --- |
| REST `GET /` | Open by design | Service information only. |
| REST `GET /courses` | Open by design | Public course catalog. |
| REST `GET /courses/{id}` | Open by design | Public course details. |
| REST `POST /courses/{id}/like` | Open spot | Anonymous likes can be automated; require identity and rate limiting if likes represent people. |
| REST `POST /students` | Open spot | Public student creation risks spam; add verification, rate limit, or admin provisioning. |
| REST `GET /students/{id}` | Open spot | Student data can be enumerated; require owner/admin and minimize returned fields. |
| REST `GET /students/{id}/enrollments` | Open spot | Enrollment history is readable by arbitrary callers; add owner/admin check. |
| REST `GET /stats/courses` | Open by design | Aggregate counts only; review if aggregates become identifying. |
| GraphQL `Query.courses` | Open by design | Public course catalog. |
| GraphQL `Query.course` | Open by design | Public course details. |
| GraphQL `Query.student` | Open spot | Student names and nested data are enumerable; add owner/admin rules. |
| GraphQL `Query.enrollments` | Open spot | Exposes enrollment records; require admin or scoped access. |
| GraphQL `Course.enrollments` | Open spot | Nested route can expose enrollment records through public courses; scope sensitive fields. |
| GraphQL `Student.enrollments` | Open spot | Student enrollment history needs owner/admin control. |
| GraphQL `Mutation.enroll` | Open spot | Must authenticate and enforce self/admin rules consistently with REST. |
| GraphQL `Mutation.likeCourse` | Open spot | Anonymous mutation can inflate likes; require identity/rate limiting if needed. |

The three intentionally closed GraphQL surfaces are `Query.me`, `Query.students` (admin only), and `Student.email` (self/admin). Other eight GraphQL surfaces remain open as Lab 8 spots.

## 4. Threat model

| Threat | Mitigation in this lab | Remaining limit |
| --- | --- | --- |
| Offline password guessing after DB disclosure | Argon2id salted hashes via pwdlib | Use strong real passwords and protect DB backups. |
| Guessing valid emails from login response/timing | Same public error and dummy Argon2 verification for unknown email | Network noise is not proof of identical timing; add rate limits/monitoring. |
| Forged, expired, or wrong-issuer JWT | HS256 signature, issuer, required claims, and expiry verification | A stolen valid token works until expiry; no revocation list. |
| Student acts as another student | REST ownership check and protected GraphQL email | Some Lab 8 routes/fields remain intentionally open, listed above. |
| Student reads all enrollments | Admin role required on REST collection and GraphQL students query | Admin accounts need strong passwords and controlled provisioning. |
| Browser cookie theft / CSRF | httpOnly, Secure on HTTPS, SameSite=Lax, POST logout | Local HTTP disables Secure; add CSRF strategy for deployments if needed. |

## 5. Experiment log

1. **Password storage and key config.** `seed_users.py` stores Argon2id hashes, not plaintext. Same-password hashes use distinct salts and both verify. The app rejects absent/short signing keys; generate a random key of at least 32 characters.
2. **Login timing.** `try_timing.py` compares repeated existing-email and missing-email attempts. In the current run, medians were about 75.2 ms and 74.3 ms. The dummy hash makes both paths perform password verification; close medians are an observation, not a guarantee. Add rate limiting in deployment.
3. **JWT tampering.** `try_tokens.py` checks a valid token plus eight malformed, expired, wrong-issuer, or forged variants; all 9 expected outcomes passed. Disabling signature verification would let callers alter role claims and impersonate admin.
4. **Role check.** `try_access.py` confirms an authenticated student gets 403 from the enrollment collection and admin gets 200. Removing the role dependency exposes all enrollment records.
5. **Ownership check.** The access matrix checks self-enrollment succeeds, a student enrolling another ID gets 403, and admin can enroll another student. Removing the guard permits IDOR by changing the student ID.
6. **GraphQL field/query checks.** `try_graphql_access.py` checks anonymous/student/admin behavior, including protected nullable email; all 9 expected assertions pass. Protecting REST alone is insufficient because GraphQL has distinct entry points and nested fields.
7. **Forged browser cookie.** `/account` redirects to login without a cookie and with a forged cookie. The proxy only checks presence; the server DAL calls `/me`, rejects the token, and redirects.
8. **Logout and token lifetime.** Logout deletes the browser cookie. A copied signed JWT can still work until its 15-minute expiry because there is no revocation list. Short lifetime limits exposure; immediate revocation needs server-side state/rotation.

The existing Lab 8 database contained seven enrollments, so checks preserved existing data and the access probe cleans only its own temporary rows. A fresh database gets the seed baseline.

## 6. Decisions

1. **JWT with short lifetime:** REST and GraphQL share bearer authentication; 15-minute expiry limits exposure. A deployed system could add refresh-token rotation or revocation.
2. **Authorization stays server-side:** proxy cookie checks improve navigation only; API dependencies and DAL verify the signed token and database user.
3. **Protect required surfaces and document remaining spots:** REST enrollment uses the shared service and ownership check. GraphQL closes the rubric's specified surfaces and clearly lists the other Lab 8 access spots.

