# Defense demonstration plan

Target seven-minute walkthrough. Run it locally in development mode. Keep screenshots or a short screen recording as a fallback because Compose and the full acceptance script have not yet been verified on this machine.

1. Open the catalog. Demonstrate title search, level/elective filters, sorting and pagination.
2. Open a course as a guest. Explain that course and lesson-list metadata is public, while liking, enrollment and lesson access require a signed-in session.
3. Register a new student with a 15-character-or-longer password. Show the account page and explain that the password is stored as an Argon2id hash and the JWT stays in an httpOnly cookie.
4. Enroll in the course. Open “My courses”, show progress, cancel, then enroll again. Explain that the API derives ownership from the token.
5. Sign in as the local demo administrator. Create a course and lesson, upload a small MP4/WebM, and show that an invalid type/oversize upload is rejected. Open the lesson and seek to demonstrate HTTP Range playback.
6. Open the same course in two windows while signed in. Like or enroll from one window and show the other counter update through a one-use WebSocket ticket.
7. Open the assistant in mock mode. Demonstrate a matching search, a recommendation and a question with no suitable catalog match. Show similar courses.
8. Finish with `check_all.py`, the architecture diagram and three decisions: owner checks come from the JWT; video files use random keys plus byte ranges; vectors use PostgreSQL arrays and mock AI is deterministic.

Use only examples that passed on the final local run. The defense script and expected outputs must be updated after completing the full acceptance checks.
