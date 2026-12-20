"""Insert missing demo catalog entries without replacing existing data."""
from sqlalchemy import select

from db import SessionLocal
from orm_models import Course

CATALOG = [
    ("modern-frontend", "Modern Frontend: React & Next.js", "React, Server Components and App Router.", "intermediate", False),
    ("backend-fastapi", "Backend Foundations: FastAPI", "REST APIs in Python with FastAPI.", "intermediate", False),
    ("databases-postgresql", "Relational Databases: PostgreSQL", "SQL schemas and database migrations.", "intermediate", False),
    ("api-design", "API Design: REST vs GraphQL", "Compare REST and GraphQL APIs.", "beginner", True),
    ("web-security", "Web Security Essentials", "Web application fundamentals.", "intermediate", False),
    ("ai-integration", "AI/LLM Integration", "Integrate language models into applications.", "beginner", True),
    ("python-basics", "Python Basics", "Variables, functions and collections in Python.", "beginner", False),
    ("typescript-basics", "TypeScript Basics", "Types, interfaces and practical TypeScript patterns.", "beginner", False),
    ("css-layouts", "CSS Layouts", "Build responsive layouts with Grid and Flexbox.", "beginner", True),
    ("async-python", "Async Python", "Coroutines, tasks and asynchronous programming.", "intermediate", False),
    ("data-visualization", "Data Visualization", "Turn datasets into readable charts and reports.", "intermediate", True),
    ("distributed-systems", "Distributed Systems", "Replication, consistency and distributed systems design.", "advanced", False),
]


def seed_catalog(db) -> int:
    existing = set(db.scalars(select(Course.id)))
    added = 0
    for slug, title, description, level, elective in CATALOG:
        if slug in existing:
            continue
        db.add(Course(id=slug, title=title, description=description, level=level,
                      is_elective=elective, credits=4, likes=0))
        added += 1
    db.commit()
    return added


if __name__ == "__main__":
    with SessionLocal() as db:
        print(f"Added courses: {seed_catalog(db)}")
