from sqlalchemy import select

from db import SessionLocal
from orm_models import Course

with SessionLocal() as first, SessionLocal() as second:
    a = first.scalar(select(Course).where(Course.id == "api-design"))
    b = second.scalar(select(Course).where(Course.id == "api-design"))
    print("Both sessions read likes:", a.likes, b.likes)
    a.likes += 1
    first.commit()
    b.likes += 1
    second.commit()
    print("After stale ORM writes, likes:", second.scalar(select(Course.likes).where(Course.id == "api-design")))

with SessionLocal() as first, SessionLocal() as second:
    first.query(Course).filter_by(id="api-design").update({Course.likes: Course.likes + 1})
    first.commit()
    second.query(Course).filter_by(id="api-design").update({Course.likes: Course.likes + 1})
    second.commit()
    print("After SQL expression increments:", second.scalar(select(Course.likes).where(Course.id == "api-design")))
