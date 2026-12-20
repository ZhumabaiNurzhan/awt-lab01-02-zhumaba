"""Compatibility entry point for the idempotent local demo seed."""
from seed_demo import seed_demo
from db import SessionLocal

if __name__ == "__main__":
    with SessionLocal() as db:
        users, enrollments = seed_demo(db)
    print(f"Demo seed complete: {users} accounts and {enrollments} enrollments added")
