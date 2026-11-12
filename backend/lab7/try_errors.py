"""Manual HTTP checks for expected validation and database errors."""
import requests

BASE = "http://127.0.0.1:8000"
checks = [
    ("duplicate email", {"name": "Second Person", "email": "aigerim@example.com"}, 409, "/students"),
    ("duplicate enrollment", {"courseId": "modern-frontend", "studentId": 1}, 409, "/enrollments"),
    ("unknown course", {"courseId": "missing-course", "studentId": 1}, 404, "/enrollments"),
    ("unknown student", {"courseId": "modern-frontend", "studentId": 99999}, 404, "/enrollments"),
    ("short student name", {"name": "A", "email": "short@example.com"}, 422, "/students"),
]
for label, payload, expected, path in checks:
    response = requests.post(BASE + path, json=payload)
    print(f"{label}: expected={expected} actual={response.status_code} {'OK' if response.status_code == expected else 'FAIL'}")
