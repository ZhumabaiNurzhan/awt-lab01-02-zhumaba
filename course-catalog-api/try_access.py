"""Check the REST request-by-role access matrix (14 assertions)."""

import httpx
from sqlalchemy import delete, select

from db import SessionLocal
from models import User  # registers the User table for model metadata
from orm_models import Course, Enrollment

BASE = "http://localhost:8000"
COURSE = "web-security"
TEMP_COURSE = False
CLIENT = httpx.Client(timeout=10)


def login(email: str, password: str) -> str:
    response = CLIENT.post(
        f"{BASE}/auth/login", data={"username": email, "password": password}
    )
    response.raise_for_status()
    return response.json()["access_token"]


with SessionLocal() as db:
    occupied = db.scalar(select(Enrollment.id).where(Enrollment.course_id == COURSE))
    if occupied:
        unused = db.scalar(
            select(Course.id)
            .where(~select(Enrollment.id).where(Enrollment.course_id == Course.id).exists())
            .order_by(Course.id)
        )
        if unused:
            COURSE = unused
        else:
            COURSE = "lab9-access-probe"
            db.add(Course(id=COURSE, title="Access probe", description="Temporary lab test",
                          credits=1, is_elective=True, likes=0, level="beginner"))
            db.commit()
            TEMP_COURSE = True


def clean() -> None:
    with SessionLocal() as db:
        db.execute(delete(Enrollment).where(Enrollment.course_id == COURSE))
        db.commit()


roles = ["anonymous", "student", "admin"]
tokens = {
    "anonymous": None,
    "student": login("aigerim@example.com", "aigerim-demo-pass"),
    "admin": login("admin@example.com", "admin-demo-password"),
}
rows = [
    ("GET /courses", "GET", "/courses", None, (200, 200, 200)),
    ("GET /me", "GET", "/me", None, (401, 200, 200)),
    ("GET /enrollments", "GET", "/enrollments", None, (401, 403, 200)),
    ("POST /enrollments, for yourself", "POST", "/enrollments",
     {"courseId": COURSE, "studentId": 1}, (401, 201, None)),
    ("POST /enrollments, for another", "POST", "/enrollments",
     {"courseId": COURSE, "studentId": 2}, (401, 403, 201)),
]
total = failed = 0
print(f"{'request':<34}" + "".join(f"{role:<15}" for role in roles))
try:
    for title, method, path, body, expected in rows:
        cells = []
        for role, wanted in zip(roles, expected):
            if wanted is None:
                cells.append("-")
                continue
            clean()
            token = tokens[role]
            headers = {"Authorization": f"Bearer {token}"} if token else {}
            response = CLIENT.request(method, BASE + path, json=body, headers=headers)
            total += 1
            failed += response.status_code != wanted
            cells.append(str(response.status_code) if response.status_code == wanted
                         else f"{response.status_code} (want {wanted})")
        print(f"{title:<34}" + "".join(f"{cell:<15}" for cell in cells))
finally:
    clean()
    if TEMP_COURSE:
        with SessionLocal() as db:
            db.delete(db.get(Course, COURSE))
            db.commit()
    CLIENT.close()
print(f"{total - failed} of {total} as expected")
