"""Login route and reusable authentication/authorization dependencies."""

from typing import Annotated
from collections import defaultdict, deque
from time import monotonic
import logging

import jwt
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from db import get_db
from models import User
from services import ServiceError
from schemas import RegistrationIn, Token
from security import DUMMY_HASH, create_access_token, password_hash, read_access_token
from orm_models import Student

SessionDep = Annotated[Session, Depends(get_db)]
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)
router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger("course_catalog.auth")
_failed_attempts: dict[str, deque[float]] = defaultdict(deque)
_WINDOW_SECONDS = 15 * 60
_MAX_FAILED_ATTEMPTS = 5


def unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=401,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def authenticate(db: Session, email: str, password: str) -> User | None:
    user = db.scalar(select(User).where(User.email == email.strip().lower()))
    stored_hash = user.password_hash if user else DUMMY_HASH
    valid = password_hash.verify(password, stored_hash)
    return user if user is not None and valid else None


@router.post("/login", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: SessionDep, response: Response) -> Token:
    email = form.username.strip().lower()
    now = monotonic()
    attempts = _failed_attempts[email]
    while attempts and now - attempts[0] >= _WINDOW_SECONDS:
        attempts.popleft()
    if len(attempts) >= _MAX_FAILED_ATTEMPTS:
        logger.warning("login rate limited email=%s", email)
        raise HTTPException(status_code=429, detail="Too many failed attempts", headers={"Retry-After": str(max(1, int(_WINDOW_SECONDS - (now - attempts[0]))) )})
    user = authenticate(db, form.username, form.password)
    if user is None:
        attempts.append(now)
        logger.warning("login failed email=%s", email)
        raise unauthorized("Incorrect email or password")
    _failed_attempts.pop(email, None)
    response.headers["Cache-Control"] = "no-store"
    return Token(access_token=create_access_token(user.id))


@router.post("/register", response_model=Token, status_code=201)
def register(data: RegistrationIn, db: SessionDep, response: Response) -> Token:
    email = str(data.email).strip().lower()
    student = Student(name=data.name.strip(), email=email)
    try:
        db.add(student)
        db.flush()
        user = User(email=email, password_hash=password_hash.hash(data.password), role="student", student_id=student.id)
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise ServiceError("EMAIL_TAKEN", "Email already in use") from exc
    response.headers["Cache-Control"] = "no-store"
    return Token(access_token=create_access_token(user.id))


def get_optional_user(
    token: Annotated[str | None, Depends(oauth2_scheme)], db: SessionDep
) -> User | None:
    if token is None:
        return None
    try:
        user_id = read_access_token(token)
    except jwt.InvalidTokenError:
        raise unauthorized("Invalid or expired token") from None
    user = db.get(User, user_id)
    if user is None:
        raise unauthorized("Invalid or expired token")
    return user


def get_current_user(user: Annotated[User | None, Depends(get_optional_user)]) -> User:
    if user is None:
        raise unauthorized("Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin role required")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


def can_access_student(user: User, student_id: int) -> bool:
    return user.role == "admin" or user.student_id == student_id
