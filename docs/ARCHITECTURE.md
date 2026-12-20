# Architecture and implementation decisions

The browser renders pages through Next.js. Public catalog reads can reach FastAPI directly; all operations that use a login go through Next.js Route Handlers, which read the httpOnly session cookie and send a Bearer token server-side. The browser receives only a short-lived, one-use WebSocket ticket. FastAPI stores catalog, users, enrollments, lessons, progress and course embeddings in PostgreSQL. Video bytes live in a named Docker volume.

```mermaid
flowchart LR
  Browser --> Web[Next.js pages and Route Handlers]
  Browser -->|public catalog reads| API[FastAPI]
  Web -->|JWT in Authorization header| API
  Browser -->|one-use WebSocket ticket| API
  API --> DB[(PostgreSQL)]
  API --> Videos[(Named video volume)]
  API --> AI[OpenAI or Gemini when AI_MODE is live]
```

```mermaid
erDiagram
  COURSES ||--o{ LESSONS : contains
  COURSES ||--o{ ENROLLMENTS : receives
  STUDENTS ||--o{ ENROLLMENTS : owns
  STUDENTS ||--o{ LESSON_PROGRESS : records
  LESSONS ||--o{ LESSON_PROGRESS : tracks
  COURSES ||--o| COURSE_EMBEDDINGS : indexed_by
  STUDENTS ||--o| USERS : linked_to
```

## Decisions

1. **Use Next.js Route Handlers for authenticated browser actions.** This keeps JWTs out of browser storage and JavaScript. Direct browser calls to FastAPI are for public catalog reads and the ticket-authenticated WebSocket.
2. **Return 403 for another student's existing record.** The API identifies the owner from the JWT and uses the same rule for student details and enrollments. The submitted student ID is only an object pointer.
3. **Store login and AI rate counters in process memory.** It is simple for a single local API process and resets on restart. Multiple API instances would each have separate counters; production scaling needs a shared store such as Redis.
4. **Use a random one-use WebSocket ticket with a short lifetime.** The JWT is never put in a URL. A ticket is consumed when a connection is accepted and cannot be reused. Tickets and broadcasts are process-local; multiple API instances need shared ticket storage and PostgreSQL LISTEN/NOTIFY or Redis for broadcasts.
5. **Store videos on the named volume and stream them through an authenticated route.** Uploads are read in chunks, checked by MP4/WebM signature and size, written with a random server filename, and committed before an old upload is deleted. The API implements byte ranges for seeking. The volume must be shared if the API is scaled to multiple instances.
6. **Store embeddings in PostgreSQL float arrays.** This keeps the local stack small and avoids another service. Cosine similarity is calculated in Python. `SEARCH_MIN_SCORE=0.15` is an initial demo threshold, not a statistically calibrated value; the team must evaluate it against several known and unknown queries before making a quality claim.
7. **Keep deterministic mock AI as the default.** It works offline and needs no API key. Live OpenAI and Gemini calls have a 20-second timeout; API keys stay server-side. A missing or failing provider does not prevent the API from starting.
8. **Use Alembic for schema changes.** The lesson/progress and embedding tables are in migrations so a new environment can reproduce the database structure.
9. **Use CSP nonces and a same-origin session cookie.** The Next proxy adds a per-request nonce and security headers. Cookie-based Route Handlers that change state check the `Origin` header; API bearer operations do not depend on cookies.
10. **Keep catalog text as plain text.** React escapes rendered course, lesson and assistant text. There is no unsanitized HTML rendering.

## Current limits

The WebSocket ticket registry, broadcast connections and request limiters are in-process and therefore intended for a single API instance. Gemini live answer and recommendation paths have been verified locally; OpenAI live mode, public deployment, HTTPS certificate/proxy behavior, and a full acceptance run against the final Compose stack remain unverified. Team membership, reviewed pull requests and the course threshold evaluation need team input.
