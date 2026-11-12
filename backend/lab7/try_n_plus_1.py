from sqlalchemy import event, select
from sqlalchemy.orm import selectinload

from db import SessionLocal, engine
from orm_models import Course

count = 0


def count_query(*args, **kwargs):
    global count
    count += 1


event.listen(engine, "before_cursor_execute", count_query)
with SessionLocal() as session:
    count = 0
    courses = session.scalars(select(Course)).all()
    for course in courses:
        _ = course.enrollments
    print(f"lazy/N+1 queries: {count}")
    count = 0
    courses = session.scalars(select(Course).options(selectinload(Course.enrollments))).all()
    for course in courses:
        _ = course.enrollments
    print(f"selectinload queries: {count}")
event.remove(engine, "before_cursor_execute", count_query)
