"""Demonstrate PostgreSQL ON DELETE CASCADE with ORM passive_deletes."""
from sqlalchemy import select

from db import SessionLocal
from orm_models import Enrollment, Student

with SessionLocal() as session:
    student = session.get(Student, 3)
    if student is None:
        print("Student id=3 is absent; load seed.sql before this experiment.")
    else:
        session.delete(student)
        session.commit()
        remaining = session.scalar(select(Enrollment.id).where(Enrollment.student_id == 3))
        print("Deleted student; remaining enrollment:", remaining)
