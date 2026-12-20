"""Add repeatable local demo accounts and enrollments without deleting data."""
from sqlalchemy import select

from db import SessionLocal
from models import User
from orm_models import Course, Enrollment, Student
from security import password_hash

STUDENTS = [
    ("Aigerim Sadykova", "aigerim@example.com", "aigerim-demo-pass"),
    ("Daniyar Bekov", "daniyar@example.com", "daniyar-demo-pass"),
    ("Asel Omarova", "asel@example.com", "asel-demo-password"),
]
ADMIN = ("admin@example.com", "admin-demo-password")
ENROLLMENTS = [("modern-frontend", "aigerim@example.com"), ("ai-integration", "aigerim@example.com"),
    ("modern-frontend", "daniyar@example.com"), ("backend-fastapi", "daniyar@example.com"),
    ("ai-integration", "daniyar@example.com"), ("ai-integration", "asel@example.com")]


def seed_demo(db) -> tuple[int, int]:
    students: dict[str, Student] = {}
    created_users = 0
    for name, email, password in STUDENTS:
        student = db.scalar(select(Student).where(Student.email == email))
        if student is None:
            student = Student(name=name, email=email)
            db.add(student)
            db.flush()
        students[email] = student
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            db.add(User(email=email, role="student", student_id=student.id, password_hash=password_hash.hash(password)))
            created_users += 1
    admin_email, admin_password = ADMIN
    if db.scalar(select(User.id).where(User.email == admin_email)) is None:
        db.add(User(email=admin_email, role="admin", password_hash=password_hash.hash(admin_password)))
        created_users += 1
    created_enrollments = 0
    for course_id, email in ENROLLMENTS:
        if db.get(Course, course_id) is None:
            continue
        if db.scalar(select(Enrollment.id).where(Enrollment.course_id == course_id,
            Enrollment.student_id == students[email].id)) is None:
            db.add(Enrollment(course_id=course_id, student_id=students[email].id))
            created_enrollments += 1
    db.commit()
    return created_users, created_enrollments


if __name__ == "__main__":
    with SessionLocal() as session:
        users, enrollments = seed_demo(session)
    print(f"Demo seed complete: {users} accounts and {enrollments} enrollments added")
