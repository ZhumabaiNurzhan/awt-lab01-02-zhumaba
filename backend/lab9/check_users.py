"""Check seeded accounts, role links, and Argon2id password hashes."""

from sqlalchemy import select

from db import SessionLocal
from models import User
from seed_users import USERS
from security import password_hash

with SessionLocal() as db:
    users = {user.email: user for user in db.scalars(select(User))}


def roles_and_links_ok() -> bool:
    return all(
        email in users and (users[email].role, users[email].student_id) == (role, student_id)
        for email, role, student_id, _ in USERS
    )


def passwords_ok() -> bool:
    return all(
        email in users and password_hash.verify(password, users[email].password_hash)
        for email, _, _, password in USERS
    )


checks = [
    ("4 users in the table", len(users) == len(USERS)),
    ("every hash is argon2id", all(u.password_hash.startswith("$argon2id$") for u in users.values())),
    ("roles and student links", roles_and_links_ok()),
    ("passwords match their hashes", passwords_ok()),
]
failed = 0
for title, passed in checks:
    failed += not passed
    print(f"{'ok  ' if passed else 'FAIL'} {title}")
print(f"{len(checks) - failed} of {len(checks)} as expected")
