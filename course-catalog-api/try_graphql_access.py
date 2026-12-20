"""Check GraphQL query and field permissions for anonymous, student, and admin."""

import httpx

BASE = "http://localhost:8000"
URL = f"{BASE}/graphql"
CLIENT = httpx.Client(timeout=10)


def login(email: str, password: str) -> str:
    response = CLIENT.post(f"{BASE}/auth/login", data={"username": email, "password": password})
    response.raise_for_status()
    return response.json()["access_token"]


STUDENT = login("aigerim@example.com", "aigerim-demo-pass")
ADMIN = login("admin@example.com", "admin-demo-password")


def ask(query: str, token: str | None = None) -> tuple[httpx.Response, dict]:
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    response = CLIENT.post(URL, json={"query": query}, headers=headers)
    return response, response.json()


cases = []
response, body = ask("{ me { email role } }")
cases.append(("me, no token", "Authentication required" in str(body.get("errors"))))
_, body = ask("{ me { email role } }", STUDENT)
cases.append(("me, student", body.get("data", {}).get("me", {}).get("email") == "aigerim@example.com"))
_, body = ask("{ students { id } }", STUDENT)
cases.append(("students, student", "Admin role required" in str(body.get("errors"))))
_, body = ask("{ students { id } }", ADMIN)
cases.append(("students, admin", len(body.get("data", {}).get("students", [])) == 3))
_, body = ask('{ student(id: "2") { name email } }', STUDENT)
student = body.get("data", {}).get("student") or {}
cases.append(("student(2).email, student", student.get("name") == "Daniyar Bekov" and student.get("email") is None
              and "Not allowed to read this field" in str(body.get("errors"))))
_, body = ask('{ student(id: "1") { email } }', STUDENT)
cases.append(("student(1).email, student", body.get("data", {}).get("student", {}).get("email") == "aigerim@example.com"))
_, body = ask('{ student(id: "2") { email } }', ADMIN)
cases.append(("student(2).email, admin", body.get("data", {}).get("student", {}).get("email") == "daniyar@example.com"))
_, body = ask("{ enrollments { student { email } } }", STUDENT)
enrollments = body.get("data", {}).get("enrollments", [])
visible = [item.get("student", {}).get("email") for item in enrollments
           if item.get("student", {}).get("email") is not None]
hidden = sum(item.get("student", {}).get("email") is None for item in enrollments)
cases.append(("enrollments -> student.email",
              bool(visible) and all(email == "aigerim@example.com" for email in visible) and hidden > 0))
bad = CLIENT.post(URL, json={"query": "{ me { email } }"},
                  headers={"Authorization": "Bearer forged.token.value"})
cases.append(("bad token", bad.status_code == 401))

failed = 0
for title, passed in cases:
    failed += not passed
    print(f"{'ok  ' if passed else 'FAIL'} {title}")
print(f"{len(cases) - failed} of {len(cases)} as expected")
CLIENT.close()
