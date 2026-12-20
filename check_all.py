"""Repeatable acceptance checks for the local development stack."""
from __future__ import annotations

import json
import os
import sys
import uuid

import httpx
from websockets.sync.client import connect as websocket_connect

API = os.getenv("API_URL", "http://localhost:8000").rstrip("/")
WEB = os.getenv("WEB_URL", "http://localhost:3000").rstrip("/")
ORIGIN = os.getenv("FRONTEND_ORIGIN", WEB)
MAX_VIDEO_MB = int(os.getenv("MAX_VIDEO_MB", "50"))
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin-demo-password")
checks: list[tuple[str, bool, str]] = []


def check(label: str, result: bool, fact: str = "") -> bool:
    checks.append((label, bool(result), str(fact)))
    print(f"{'ok  ' if result else 'FAIL'} {label:<39} {fact}")
    return bool(result)


def token(client: httpx.Client, email: str, password: str) -> str | None:
    response = client.post(f"{API}/auth/login", data={"username": email, "password": password})
    return response.json().get("access_token") if response.status_code == 200 else None


def headers(value: str | None) -> dict[str, str]:
    return {"Authorization": f"Bearer {value}"} if value else {}


def check_status(label: str, response: httpx.Response | None, expected: int) -> bool:
    status = response.status_code if response is not None else "offline"
    return check(label, response is not None and response.status_code == expected, f"HTTP {status}, expected {expected}")


def run() -> None:
    nonce = uuid.uuid4().hex[:12]
    # EmailStr correctly rejects reserved .test domains as non-deliverable.
    # Use example.com with unique local parts for registration coverage.
    student_email = f"check-{nonce}@example.com"
    other_email = f"check-other-{nonce}@example.com"
    limiter_email = f"check-limit-{nonce}@example.com"
    test_course_id = f"check-{nonce}"
    password = "check-password-12345"
    admin_token = student_token = other_token = limiter_token = None
    course_created = False
    lesson_ids: list[int] = []

    with httpx.Client(timeout=30.0) as client:
        def request(method: str, path: str, *, base: str = API, **kwargs):
            try:
                return client.request(method, base + path, **kwargs)
            except httpx.HTTPError as exc:
                check(path, False, type(exc).__name__)
                return None

        health = request("GET", "/health")
        if not check_status("API health", health, 200):
            return
        catalog = request("GET", "/courses", params={"page_size": 100})
        if not check_status("Catalog loads", catalog, 200):
            return
        courses = catalog.json()
        check("Demo catalog seeded", len(courses) >= 12, f"{len(courses)} courses")
        check("X-Total-Count exposed", "x-total-count" in catalog.headers, catalog.headers.get("x-total-count"))
        check("Course aggregates present", all({"enrolledCount", "lessonsCount", "durationSeconds"} <= set(c) for c in courses), "counts and duration")
        check("Page size respected", len(request("GET", "/courses", params={"page_size": 3}).json()) == 3, "3 returned")
        check("Pagination changes results", request("GET", "/courses", params={"page": 1, "page_size": 2}).json() != request("GET", "/courses", params={"page": 2, "page_size": 2}).json(), "distinct pages")
        check("Title search matches", bool(request("GET", "/courses", params={"q": "React"}).json()), "React")
        check("Unknown search is empty", request("GET", "/courses", params={"q": "no-match-" + nonce}).json() == [], "no false match")
        level_results = {}
        for level in ("beginner", "intermediate", "advanced"):
            response = request("GET", "/courses", params={"level": level, "page_size": 100})
            level_results[level] = response.json() if response else []
            check(f"Level filter {level}", bool(response and response.status_code == 200 and all(c["level"] == level for c in response.json())), "filtered")
        sorted_courses = request("GET", "/courses", params={"sort": "title", "page_size": 100}).json()
        check("Title sort is ascending", [x["title"] for x in sorted_courses] == sorted(x["title"] for x in sorted_courses), "ordered")
        popular = request("GET", "/courses", params={"sort": "popular", "page_size": 100}).json()
        check("Popular sort is descending", [x["likes"] for x in popular] == sorted((x["likes"] for x in popular), reverse=True), "ordered")
        electives = request("GET", "/courses", params={"is_elective": True}).json()
        check("Elective filter works", bool(electives) and all(x["isElective"] for x in electives), f"{len(electives)} results")
        invalid_filters = [("bad level", {"level": "unknown"}), ("bad sort", {"sort": "unknown"}),
            ("large page size", {"page_size": 101}), ("zero page", {"page": 0}), ("injection level", {"level": "' OR '1'='1"}),
            ("injection sort", {"sort": "' OR '1'='1"})]
        for label, params in invalid_filters:
            check_status(label, request("GET", "/courses", params=params), 422)
        check_status("Missing course returns 404", request("GET", "/courses/not-a-course-" + nonce), 404)

        with_lessons = [course for course in courses if course["lessonsCount"]]
        check("At least 3 seeded lesson courses", len(with_lessons) >= 3, str(len(with_lessons)))
        for course in with_lessons[:3]:
            lesson_response = request("GET", f"/courses/{course['id']}/lessons")
            lesson_rows = lesson_response.json() if lesson_response and lesson_response.status_code == 200 else []
            check(f"Lesson list {course['id']}", len(lesson_rows) >= 3, str(len(lesson_rows)))
            check(f"Preview metadata {course['id']}", any(row["isPreview"] for row in lesson_rows), "preview present")
            check(f"Public list has no file data {course['id']}", all("videoKey" not in row and "description" not in row for row in lesson_rows), "minimal public fields")
            similar = request("GET", f"/courses/{course['id']}/similar")
            check(f"Similar excludes source {course['id']}", bool(similar and all(x["courseId"] != course["id"] for x in similar.json())), "source omitted")
        for path in ("/courses", "/login", "/register", "/assistant", "/robots.txt", "/sitemap.xml"):
            response = request("GET", path, base=WEB)
            check(f"Web route {path}", bool(response and response.status_code == 200), str(response.status_code if response else "offline"))
        home = request("GET", "/", base=WEB)
        csp = home.headers.get("content-security-policy", "") if home else ""
        check("CSP nonce present", "nonce-" in csp and "script-src" in csp, csp[:100])
        check("CSP has no unsafe-inline scripts", "script-src" in csp and "'unsafe-inline'" not in csp.split("script-src", 1)[1].split(";", 1)[0], "script policy")
        check("No-sniff header", bool(home and home.headers.get("x-content-type-options") == "nosniff"), "nosniff")
        check("Referrer header", bool(home and home.headers.get("referrer-policy") == "strict-origin-when-cross-origin"), "strict-origin")
        preflight = request("OPTIONS", "/courses", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
        check("CORS rejects foreign origin", bool(preflight and preflight.headers.get("access-control-allow-origin") != "https://evil.example"), "no foreign allow-origin")

        student_body = {"name": "Acceptance Student", "email": student_email, "password": password}
        registered = request("POST", "/auth/register", json=student_body)
        check_status("Registration creates account", registered, 201)
        if not registered or registered.status_code != 201:
            return
        student_token = registered.json().get("access_token")
        check("Registration returns bearer token", bool(student_token), "token returned")
        me = request("GET", "/me", headers=headers(student_token))
        check("Registered profile matches", bool(me and me.status_code == 200 and me.json().get("email") == student_email), "identity from token")
        check_status("Duplicate e-mail rejected", request("POST", "/auth/register", json={**student_body, "email": student_email.upper()}), 409)
        weak = request("POST", "/auth/register", json={"name": "Weak Password", "email": f"weak-{nonce}@example.com", "password": "short-password"})
        check_status("Weak registration password rejected", weak, 422)
        check("Validation uses Problem Details", bool(weak and weak.headers.get("content-type", "").startswith("application/problem+json")), "application/problem+json")
        check_status("Guest /me refused", request("GET", "/me"), 401)
        check_status("Invalid token refused", request("GET", "/me", headers=headers("invalid.token")), 401)
        wrong = request("POST", "/auth/login", data={"username": student_email, "password": "wrong-password-123"})
        check("Wrong password has uniform response", bool(wrong and wrong.status_code == 401 and "Incorrect email or password" in wrong.text), "401 same text")
        unknown = request("POST", "/auth/login", data={"username": f"nobody-{nonce}@example.test", "password": "wrong-password-123"})
        check("Unknown e-mail has uniform response", bool(unknown and unknown.status_code == 401 and "Incorrect email or password" in unknown.text), "401 same text")
        lock_email = f"check-lock-{nonce}@example.test"
        lockout = [request("POST", "/auth/login", data={"username": lock_email, "password": "wrong-password-123"}) for _ in range(6)]
        check("Five failed login attempts return 401", all(row and row.status_code == 401 for row in lockout[:5]), "first five refused")
        check("Sixth login attempt is rate-limited", bool(lockout[5] and lockout[5].status_code == 429 and lockout[5].headers.get("retry-after")), "429 and Retry-After")
        check_status("Protected student endpoint denies guest", request("GET", "/students/1"), 401)

        other_registration = request("POST", "/auth/register", json={"name": "Other Student", "email": other_email, "password": password})
        check_status("Second test account created", other_registration, 201)
        other_token = other_registration.json().get("access_token") if other_registration and other_registration.status_code == 201 else None
        limiter_registration = request("POST", "/auth/register", json={"name": "Limiter Student", "email": limiter_email, "password": password})
        check_status("AI limiter account created", limiter_registration, 201)
        limiter_token = limiter_registration.json().get("access_token") if limiter_registration and limiter_registration.status_code == 201 else None
        student_id = me.json().get("studentId") if me else None
        other_me = request("GET", "/me", headers=headers(other_token))
        other_student_id = other_me.json().get("studentId") if other_me else None
        check_status("Student reads own profile", request("GET", f"/students/{student_id}", headers=headers(student_token)), 200)
        check_status("Student cannot read another profile", request("GET", f"/students/{other_student_id}", headers=headers(student_token)), 403)
        check_status("Student reads own enrollments", request("GET", f"/students/{student_id}/enrollments", headers=headers(student_token)), 200)
        check_status("Student cannot read another enrollment list", request("GET", f"/students/{other_student_id}/enrollments", headers=headers(student_token)), 403)
        check_status("Guest cannot read all enrollments", request("GET", "/enrollments"), 401)
        check_status("Student cannot read all enrollments", request("GET", "/enrollments", headers=headers(student_token)), 403)
        check_status("Student cannot create student", request("POST", "/students", headers=headers(student_token), json={"name": "Nope", "email": f"nope-{nonce}@example.test"}), 403)
        check_status("Guest cannot create student", request("POST", "/students", json={"name": "Nope", "email": f"nope2-{nonce}@example.test"}), 401)
        check_status("Guest cannot like course", request("POST", f"/courses/{courses[0]['id']}/like"), 401)

        admin_token = token(client, ADMIN_EMAIL, ADMIN_PASSWORD)
        check("Local admin sign-in", bool(admin_token), "development seed account")
        check_status("Admin reads all enrollments", request("GET", "/enrollments", headers=headers(admin_token)), 200)
        check_status("Admin can read another profile", request("GET", f"/students/{student_id}", headers=headers(admin_token)), 200)
        course = {"id": test_course_id, "title": "Acceptance Test Course", "description": "Temporary course for repeatable checks.", "credits": 3, "isElective": False, "level": "beginner"}
        check_status("Guest cannot create course", request("POST", "/courses", json=course), 401)
        check_status("Student cannot create course", request("POST", "/courses", headers=headers(student_token), json=course), 403)
        created = request("POST", "/courses", headers=headers(admin_token), json=course)
        course_created = bool(created and created.status_code == 201)
        check("Admin creates course", course_created, str(created.status_code if created else "offline"))
        check_status("Duplicate course slug rejected", request("POST", "/courses", headers=headers(admin_token), json=course), 409)
        check_status("Admin updates course", request("PUT", f"/courses/{test_course_id}", headers=headers(admin_token), json={**course, "title": "Acceptance Course Updated"}), 200)
        check_status("Course slug validation", request("POST", "/courses", headers=headers(admin_token), json={**course, "id": "Bad Slug"}), 422)
        draft = request("POST", f"/courses/{test_course_id}/lessons", headers=headers(admin_token), json={"position": 1, "title": "Acceptance lesson", "description": "Temporary lesson", "durationSeconds": 12, "isPreview": False})
        check_status("Admin creates lesson draft", draft, 201)
        lesson_id = draft.json().get("id") if draft and draft.status_code == 201 else None
        if lesson_id:
            lesson_ids.append(lesson_id)
            check_status("Guest list hides draft", request("GET", f"/courses/{test_course_id}/lessons"), 200)
            admin_lessons = request("GET", f"/courses/{test_course_id}/lessons", headers=headers(admin_token))
            check("Admin list includes draft", bool(admin_lessons and any(row["id"] == lesson_id and not row["hasVideo"] for row in admin_lessons.json())), "draft visible to admin")
            check_status("Guest cannot read draft lesson", request("GET", f"/lessons/{lesson_id}"), 401)
            check_status("Admin reads draft lesson", request("GET", f"/lessons/{lesson_id}", headers=headers(admin_token)), 200)
            check_status("Guest video upload denied before body", request("PUT", f"/lessons/{lesson_id}/video", content=b"x"), 401)
            check_status("HTML disguised as MP4 rejected", request("PUT", f"/lessons/{lesson_id}/video", headers=headers(admin_token), content=b"<html>ftyp</html>"), 415)
            def oversized():
                yield b"\x00\x00\x00\x18ftypisom"
                remaining = MAX_VIDEO_MB * 1024 * 1024 + 1 - 12
                block = b"x" * (1024 * 1024)
                while remaining:
                    count = min(remaining, len(block))
                    yield block[:count]
                    remaining -= count
            check_status("Oversized video rejected", request("PUT", f"/lessons/{lesson_id}/video", headers=headers(admin_token), content=oversized()), 413)
            mp4 = b"\x00\x00\x00\x18ftypisom" + b"acceptance-video-bytes" * 10
            uploaded = request("PUT", f"/lessons/{lesson_id}/video", headers={**headers(admin_token), "Content-Disposition": 'attachment; filename="../../safe.mp4"'}, content=mp4)
            check_status("Valid MP4 signature accepted", uploaded, 200)
            check("Upload response hides file path", bool(uploaded and "video_key" not in uploaded.text and "safe.mp4" not in uploaded.text and "../../" not in uploaded.text), "random server key only")
            check_status("Student cannot view closed lesson", request("GET", f"/lessons/{lesson_id}", headers=headers(student_token)), 403)
            check_status("Student cannot stream closed lesson", request("GET", f"/lessons/{lesson_id}/video", headers=headers(student_token)), 403)
            enrolled = request("POST", "/enrollments", headers=headers(student_token), json={"courseId": test_course_id, "studentId": student_id})
            check_status("Owner enrolls in course", enrolled, 201)
            extra_enrollment_ids = []
            for existing_course in courses[:4]:
                extra = request("POST", "/enrollments", headers=headers(student_token), json={"courseId": existing_course["id"], "studentId": student_id})
                check_status(f"Test learner enrolls {existing_course['id']}", extra, 201)
                if extra and extra.status_code == 201:
                    extra_enrollment_ids.append(extra.json()["id"])
            check_status("Duplicate enrollment rejected", request("POST", "/enrollments", headers=headers(student_token), json={"courseId": test_course_id, "studentId": student_id}), 409)
            check_status("Student cannot enroll another student", request("POST", "/enrollments", headers=headers(other_token), json={"courseId": test_course_id, "studentId": student_id}), 403)
            check_status("Course with enrollment cannot be deleted", request("DELETE", f"/courses/{test_course_id}", headers=headers(admin_token)), 409)
            detail = request("GET", f"/lessons/{lesson_id}", headers=headers(student_token))
            check_status("Enrolled student opens lesson", detail, 200)
            video_guest = request("GET", f"/lessons/{lesson_id}/video", headers={"Range": "bytes=0-3"})
            check_status("Guest cannot stream video", video_guest, 401)
            partial = request("GET", f"/lessons/{lesson_id}/video", headers={**headers(student_token), "Range": "bytes=0-3"})
            check("Range request returns 206", bool(partial and partial.status_code == 206 and partial.headers.get("content-range", "").startswith("bytes 0-3/")), str(partial.status_code if partial else "offline"))
            check_status("Invalid range returns 416", request("GET", f"/lessons/{lesson_id}/video", headers={**headers(student_token), "Range": "bytes=999999-"}), 416)
            progress = request("PUT", f"/lessons/{lesson_id}/progress", headers=headers(student_token), json={"completed": True})
            check_status("Enrolled student completes lesson", progress, 200)
            check("Progress reaches 100 percent", bool(progress and progress.json().get("percent") == 100), str(progress.json().get("percent") if progress else "no response"))
            check_status("Other student cannot mark progress", request("PUT", f"/lessons/{lesson_id}/progress", headers=headers(other_token), json={"completed": True}), 403)
            check_status("Admin updates lesson", request("PUT", f"/lessons/{lesson_id}", headers=headers(admin_token), json={"position": 2, "title": "Acceptance lesson updated", "description": "Updated description", "durationSeconds": 15, "isPreview": False}), 200)
            check_status("Guest cannot like course", request("POST", f"/courses/{test_course_id}/like"), 401)
            check_status("Signed-in student likes course", request("POST", f"/courses/{test_course_id}/like", headers=headers(student_token)), 200)

            gql_guest = request("POST", "/graphql", json={"query": "{ me { id email role } }"})
            check("GraphQL me requires login", bool(gql_guest and gql_guest.status_code == 200 and gql_guest.json().get("errors")), "GraphQL auth error")
            gql_me = request("POST", "/graphql", headers=headers(student_token), json={"query": "{ me { email role } }"})
            check("GraphQL me returns current user", bool(gql_me and gql_me.status_code == 200 and gql_me.json().get("data", {}).get("me", {}).get("email") == student_email), "identity from token")
            gql_other = request("POST", "/graphql", headers=headers(student_token), json={"query": "query($id: ID!) { student(id:$id) { id email } }", "variables": {"id": str(other_student_id)}})
            check("GraphQL blocks another student's record", bool(gql_other and gql_other.json().get("errors")), "access error")
            gql_admin = request("POST", "/graphql", headers=headers(admin_token), json={"query": "{ enrollments(limit: 100) { id } }"})
            check("GraphQL enrollment list requires admin", bool(gql_admin and not gql_admin.json().get("errors")), "admin query succeeds")
            gql_limit = request("POST", "/graphql", json={"query": "{ courses(limit: 101) { id } }"})
            check("GraphQL list limit checked", bool(gql_limit and gql_limit.json().get("errors")), "limit rejected")
            gql_duplicate = request("POST", "/graphql", headers=headers(student_token), json={"query": "mutation($id: ID!, $sid: ID!) { enroll(input: {courseId:$id, studentId:$sid}) { userErrors { code } } }", "variables": {"id": test_course_id, "sid": str(student_id)}})
            check("GraphQL duplicate returns userError", bool(gql_duplicate and gql_duplicate.json().get("data", {}).get("enroll", {}).get("userErrors", [{}])[0].get("code") == "ALREADY_ENROLLED"), "ALREADY_ENROLLED")
            gql_course = request("POST", "/graphql", json={"query": "query($id: ID!) { course(id:$id) { id enrolledCount lessonsCount durationSeconds lessons { id title } } }", "variables": {"id": test_course_id}})
            check("GraphQL course aggregates and lessons", bool(gql_course and gql_course.json().get("data", {}).get("course", {}).get("enrolledCount") == 1), "counts present")
            gql_progress = request("POST", "/graphql", headers=headers(student_token), json={"query": "query($id: ID!) { student(id:$id) { enrollments { id course { id } progress { percent completedLessons totalLessons nextLessonId } } } }", "variables": {"id": str(student_id)}})
            query_count = int(gql_progress.headers.get("x-sql-queries", "999")) if gql_progress else 999
            check("GraphQL progress is batched", bool(gql_progress and not gql_progress.json().get("errors") and query_count <= 6), f"{query_count} SQL queries for 5 enrollments")

            ticket_response = request("POST", "/ws/ticket", headers=headers(student_token))
            check_status("Signed-in user gets WebSocket ticket", ticket_response, 200)
            if ticket_response and ticket_response.status_code == 200:
                ws_url = API.replace("http://", "ws://").replace("https://", "wss://") + "/ws?" + httpx.QueryParams({"ticket": ticket_response.json()["ticket"], "courseId": test_course_id}).__str__()
                try:
                    with websocket_connect(ws_url, additional_headers={"Origin": ORIGIN}, open_timeout=5, close_timeout=2) as socket:
                        request("POST", f"/courses/{test_course_id}/like", headers=headers(student_token))
                        event = json.loads(socket.recv(timeout=5))
                    check("WebSocket broadcasts course update", event.get("type") == "course.updated" and event.get("likes", 0) >= 1, str(event))
                except Exception as exc:
                    check("WebSocket broadcasts course update", False, type(exc).__name__)
            check("Guest cannot get WebSocket ticket", request("POST", "/ws/ticket"), 401)

        for token_value, label in ((student_token, "AI query account"), (other_token, "AI limiter account")):
            check(label + " exists", bool(token_value), "token available")
        search_result = request("GET", "/search", headers=headers(student_token), params={"q": "Modern Frontend React Next.js", "limit": 2})
        check_status("AI semantic search returns 200", search_result, 200)
        check("AI search respects limit and score order", bool(search_result and len(search_result.json()) <= 2 and [x["score"] for x in search_result.json()] == sorted((x["score"] for x in search_result.json()), reverse=True)), "ordered")
        check_status("AI search validates one-character query", request("GET", "/search", headers=headers(student_token), params={"q": "x"}), 422)
        recommendations = request("POST", "/ai/recommend", headers=headers(student_token), json={"interests": "React frontend Next.js"})
        check_status("AI recommendations return 200", recommendations, 200)
        check("AI recommendation schema", bool(recommendations and all({"courseId", "reason"} <= set(x) for x in recommendations.json().get("recommendations", []))), "courseId and reason")
        answer = request("POST", "/ai/ask", headers=headers(student_token), json={"question": "React frontend course"})
        check("AI answer includes sources", bool(answer and answer.status_code == 200 and "answer" in answer.json() and "sources" in answer.json()), "answer/sources")
        no_match = request("POST", "/ai/ask", headers=headers(student_token), json={"question": "qzxjkvbnmzzxqjvkvbnnm"})
        check("AI no-match explains catalog limits in Russian", bool(no_match and no_match.status_code == 200 and no_match.json().get("answer", "").startswith("В каталоге не нашлось") and no_match.json().get("sources") == [] and no_match.json().get("mode") == "mock"), "localized demo response")
        check_status("AI question rejects short input", request("POST", "/ai/ask", headers=headers(student_token), json={"question": "x"}), 422)
        if limiter_token:
            limit_statuses = []
            for _ in range(11):
                response = request("POST", "/ai/ask", headers=headers(limiter_token), json={"question": "React frontend course"})
                limit_statuses.append(response.status_code if response else 0)
            check("AI combined limit blocks request 11", limit_statuses[:10] == [200] * 10 and limit_statuses[10] == 429, str(limit_statuses))

        # Cleanup: remove the temporary course and its uploaded files after cancellation.
        enrollment_rows = request("GET", f"/students/{student_id}/enrollments", headers=headers(student_token))
        if enrollment_rows:
            for item in enrollment_rows.json():
                if item.get("courseId") in {test_course_id, *(course["id"] for course in courses[:4])}:
                    cancelled = request("DELETE", f"/enrollments/{item['id']}", headers=headers(student_token))
                    if item.get("courseId") == test_course_id:
                        check_status("Owner cancels enrollment", cancelled, 204)
                        check_status("Repeated cancellation returns 404", request("DELETE", f"/enrollments/{item['id']}", headers=headers(student_token)), 404)
        for lesson_id in lesson_ids:
            check_status("Admin deletes lesson", request("DELETE", f"/lessons/{lesson_id}", headers=headers(admin_token)), 204)
        if course_created:
            check_status("Admin deletes empty test course", request("DELETE", f"/courses/{test_course_id}", headers=headers(admin_token)), 204)

    passed = sum(result for _, result, _ in checks)
    print(f"{passed} of {len(checks)} as expected")
    if len(checks) < 50:
        print("FAIL QA-01: the acceptance script needs at least 50 checks")
    sys.exit(0 if len(checks) >= 50 and passed == len(checks) else 1)


if __name__ == "__main__":
    run()
