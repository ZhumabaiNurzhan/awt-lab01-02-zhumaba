from typing import Annotated, Literal
from pathlib import Path
from uuid import uuid4
import os
from contextlib import asynccontextmanager
import logging
from collections import defaultdict, deque
from time import monotonic

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session
from starlette.responses import StreamingResponse

import auth
import problem
import services
import counter
import ai_catalog
import learning
from pydantic import BaseModel, Field
from db import get_db
from auth import AdminUser, CurrentUser, can_access_student
from graphql_api import graphql_app
from orm_models import Course, Enrollment, Lesson, Student
from schemas import CourseCreate, CourseOut, CourseStats, CourseUpdate, EnrollmentDetail, EnrollmentIn, EnrollmentOut, LessonCreate, LessonDetail, LessonSummary, LessonUpdate, StudentIn, StudentOut, UserOut
from config import settings
from models import User
from db import SessionLocal
from security import password_hash
import realtime

SessionDep = Annotated[Session, Depends(get_db)]

production = settings.environment == "production"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if production:
        if not settings.admin_email or not settings.admin_password or len(settings.admin_password) < 15:
            raise RuntimeError("Production requires ADMIN_EMAIL and an ADMIN_PASSWORD of at least 15 characters")
        with SessionLocal() as db:
            email = settings.admin_email.strip().lower()
            if db.scalar(select(User.id).where(User.email == email)) is None:
                db.add(User(email=email, password_hash=password_hash.hash(settings.admin_password), role="admin"))
                db.commit()
    yield


app = FastAPI(title="Course Catalog API", docs_url=None if production else "/docs",
    redoc_url=None if production else "/redoc", openapi_url=None if production else "/openapi.json", lifespan=lifespan)
problem.install(app)


@app.exception_handler(OperationalError)
async def database_unavailable(request: Request, _exc: OperationalError):
    return problem.problem(request, 503, "Service Unavailable", "Database unavailable",
        type=problem.BASE + "database-unavailable")


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    logging.getLogger("course_catalog.api").error("request failed path=%s error_type=%s", request.url.path, type(exc).__name__)
    return problem.problem(request, 500, "Internal Server Error", "The request could not be completed")
counter.install(app)
app.include_router(graphql_app, prefix="/graphql")
app.include_router(auth.router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Range"],
    expose_headers=["X-Total-Count", "X-SQL-Queries"],
)

_ai_requests: dict[int, deque[float]] = defaultdict(deque)


def enforce_ai_limit(user: User) -> None:
    now = monotonic()
    for user_id, queue in list(_ai_requests.items()):
        while queue and now - queue[0] >= 60:
            queue.popleft()
        if not queue:
            _ai_requests.pop(user_id, None)
    attempts = _ai_requests[user.id]
    while attempts and now - attempts[0] >= 60:
        attempts.popleft()
    if len(attempts) >= 10:
        retry_after = max(1, int(60 - (now - attempts[0])))
        raise HTTPException(status_code=429, detail="Too many AI requests", headers={"Retry-After": str(retry_after)})
    attempts.append(now)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    errors = [{key: value for key, value in error.items() if key not in {"input", "ctx"}} for error in exc.errors()]
    return problem.problem(request, 422, "Unprocessable Content", "Request validation failed", errors=errors)


class Interests(BaseModel):
    interests: str = Field(min_length=3, max_length=500)


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=500)


class Completion(BaseModel):
    completed: bool


class TicketOut(BaseModel):
    ticket: str


@app.get("/courses/{course_id}/progress")
def course_progress(course_id: str, db: SessionDep, user: CurrentUser):
    return learning.progress(db, course_id, user.student_id)


@app.put("/lessons/{lesson_id}/progress")
def update_progress(lesson_id: int, data: Completion, db: SessionDep, user: CurrentUser):
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Student enrollment required")
    return learning.mark_completed(db, lesson_id, user.student_id, data.completed)


@app.get("/search")
def search_courses(db: SessionDep, user: CurrentUser, q: str = Query(min_length=2, max_length=200), limit: int = Query(5, ge=1, le=10)):
    enforce_ai_limit(user)
    return ai_catalog.search(db, q, limit)


@app.post("/ai/recommend")
def recommend(data: Interests, db: SessionDep, user: CurrentUser):
    enforce_ai_limit(user)
    excluded = set(db.scalars(select(Enrollment.course_id).where(Enrollment.student_id == user.student_id)))
    return ai_catalog.recommend(db, data.interests, excluded)


@app.post("/ai/ask")
def ask(data: Question, db: SessionDep, user: CurrentUser):
    enforce_ai_limit(user)
    return ai_catalog.answer(db, data.question)


@app.get("/health")
def health(db: SessionDep):
    from sqlalchemy import text
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable") from None
    return {"status": "ok"}


@app.post("/ws/ticket", response_model=TicketOut)
def websocket_ticket(user: CurrentUser):
    return TicketOut(ticket=realtime.issue_ticket(user.id))


@app.websocket("/ws")
async def course_updates(websocket: WebSocket):
    if websocket.headers.get("origin") != settings.frontend_origin:
        await websocket.close(code=4403)
        return
    ticket = websocket.query_params.get("ticket")
    course_id = websocket.query_params.get("courseId", "")
    user_id = realtime.consume_ticket(ticket)
    if user_id is None or not course_id or len(course_id) > 64:
        await websocket.close(code=4401)
        return
    with SessionLocal() as db:
        if db.get(User, user_id) is None or db.get(Course, course_id) is None:
            await websocket.close(code=4401)
            return
    await realtime.broadcasts.connect(course_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        realtime.broadcasts.disconnect(course_id, websocket)


def course_summary_query():
    enrolled = select(func.count(Enrollment.id)).where(Enrollment.course_id == Course.id).correlate(Course).scalar_subquery()
    lessons = select(func.count(Lesson.id)).where(Lesson.course_id == Course.id, Lesson.video_key.is_not(None)).correlate(Course).scalar_subquery()
    duration = select(func.coalesce(func.sum(Lesson.duration_seconds), 0)).where(Lesson.course_id == Course.id, Lesson.video_key.is_not(None)).correlate(Course).scalar_subquery()
    return select(Course, enrolled.label("enrolled_count"), lessons.label("lessons_count"), duration.label("duration_seconds"))


def course_summary(row):
    course, enrolled, lessons, duration = row
    return {**CourseOut.model_validate(course).model_dump(), "enrolled_count": enrolled, "lessons_count": lessons, "duration_seconds": duration}


@app.get("/")
def read_root(_: CurrentUser):
    return {"message": "Course Catalog API is running"}


@app.get("/me", response_model=UserOut)
def read_me(user: CurrentUser):
    return user


@app.get("/courses", response_model=list[CourseOut])
def list_courses(
    db: SessionDep,
    response: Response,
    q: str | None = Query(None, max_length=120),
    is_elective: bool | None = None,
    level: Literal["beginner", "intermediate", "advanced"] | None = None,
    sort: Literal["popular", "title"] = "popular",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    stmt = select(Course)
    if q and q.strip():
        stmt = stmt.where(Course.title.icontains(q.strip(), autoescape=True))
    if is_elective is not None:
        stmt = stmt.where(Course.is_elective == is_elective)
    if level:
        stmt = stmt.where(Course.level == level)
    response.headers["X-Total-Count"] = str(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    stmt = stmt.order_by(Course.title.asc()) if sort == "title" else stmt.order_by(Course.likes.desc(), Course.id)
    ids = stmt.with_only_columns(Course.id).offset((page - 1) * page_size).limit(page_size)
    rows = db.execute(course_summary_query().where(Course.id.in_(ids)).order_by(Course.title if sort == "title" else Course.likes.desc(), Course.id)).all()
    return [course_summary(row) for row in rows]


@app.get("/courses/{course_id}", response_model=CourseOut)
def get_course(course_id: str, db: SessionDep):
    row = db.execute(course_summary_query().where(Course.id == course_id)).one_or_none()
    if row is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    return course_summary(row)


@app.get("/courses/{course_id}/lessons")
def list_lessons(course_id: str, db: SessionDep, user: Annotated[User | None, Depends(auth.get_optional_user)]):
    if db.get(Course, course_id) is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    stmt = select(Lesson).where(Lesson.course_id == course_id).order_by(Lesson.position, Lesson.id)
    if user is None or user.role != "admin":
        stmt = stmt.where(Lesson.video_key.is_not(None))
    lessons = db.scalars(stmt).all()
    if user is not None and user.role == "admin":
        return [LessonDetail.model_validate({"id": x.id, "position": x.position, "title": x.title,
            "description": x.description, "duration_seconds": x.duration_seconds, "is_preview": x.is_preview,
            "has_video": x.video_key is not None, "video_type": x.video_type, "video_size": x.video_size}) for x in lessons]
    return [LessonSummary.model_validate(x) for x in lessons]


@app.get("/courses/{course_id}/similar")
def similar_courses(course_id: str, db: SessionDep, limit: int = Query(4, ge=1, le=10)):
    if db.get(Course, course_id) is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    return ai_catalog.similar(db, course_id, limit)


@app.post("/courses", response_model=CourseOut, status_code=201)
def create_course(data: CourseCreate, db: SessionDep, _: AdminUser):
    course = Course(**data.model_dump())
    db.add(course)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if getattr(getattr(exc.orig, "diag", None), "constraint_name", None) == "courses_pkey":
            raise services.ServiceError("COURSE_ID_TAKEN", "Course id already in use") from exc
        raise
    try:
        ai_catalog.reindex(db)
    except Exception:
        db.rollback()
        logging.getLogger("course_catalog.ai").warning("Embedding refresh failed after course creation")
    return course_summary(db.execute(course_summary_query().where(Course.id == course.id)).one())


@app.put("/courses/{course_id}", response_model=CourseOut)
async def update_course(course_id: str, data: CourseUpdate, db: SessionDep, _: AdminUser):
    course = db.get(Course, course_id)
    if course is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    for key, value in data.model_dump().items():
        setattr(course, key, value)
    db.commit()
    try:
        ai_catalog.reindex(db)
    except Exception:
        db.rollback()
        logging.getLogger("course_catalog.ai").warning("Embedding refresh failed after course update")
    await realtime.broadcasts.publish_course(db, course_id)
    return course_summary(db.execute(course_summary_query().where(Course.id == course_id)).one())


@app.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, db: SessionDep, _: AdminUser):
    course = db.get(Course, course_id)
    if course is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    if db.scalar(select(Enrollment.id).where(Enrollment.course_id == course_id)) is not None:
        raise services.ServiceError("COURSE_HAS_ENROLLMENTS", "Course has enrollments")
    video_keys = list(db.scalars(select(Lesson.video_key).where(Lesson.course_id == course_id, Lesson.video_key.is_not(None))))
    db.delete(course)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise services.ServiceError("COURSE_HAS_ENROLLMENTS", "Course has enrollments") from exc
    for key in video_keys:
        (Path(settings.video_dir) / Path(key).name).unlink(missing_ok=True)


@app.post("/courses/{course_id}/lessons", response_model=LessonDetail, status_code=201)
def create_lesson(course_id: str, data: LessonCreate, db: SessionDep, _: AdminUser):
    if db.get(Course, course_id) is None:
        raise services.ServiceError("COURSE_NOT_FOUND", "Course not found")
    lesson = Lesson(course_id=course_id, **data.model_dump())
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    return lesson_detail(lesson)


@app.put("/lessons/{lesson_id}", response_model=LessonDetail)
def update_lesson(lesson_id: int, data: LessonUpdate, db: SessionDep, _: AdminUser):
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise services.ServiceError("LESSON_NOT_FOUND", "Lesson not found")
    for key, value in data.model_dump().items():
        setattr(lesson, key, value)
    db.commit()
    db.refresh(lesson)
    return lesson_detail(lesson)


@app.delete("/lessons/{lesson_id}", status_code=204)
def delete_lesson(lesson_id: int, db: SessionDep, _: AdminUser):
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise services.ServiceError("LESSON_NOT_FOUND", "Lesson not found")
    key = lesson.video_key
    db.delete(lesson)
    db.commit()
    if key:
        (Path(settings.video_dir) / Path(key).name).unlink(missing_ok=True)


def accessible_lesson(lesson_id: int, db: Session, user: User | None) -> Lesson:
    if user is None:
        raise auth.unauthorized("Not authenticated")
    lesson = db.get(Lesson, lesson_id)
    if lesson is None or (lesson.video_key is None and user.role != "admin"):
        raise services.ServiceError("LESSON_NOT_FOUND", "Lesson not found")
    if user.role == "admin" or lesson.is_preview:
        return lesson
    enrolled = db.scalar(select(Enrollment.id).where(Enrollment.course_id == lesson.course_id,
        Enrollment.student_id == user.student_id))
    if enrolled is None:
        raise HTTPException(status_code=403, detail="Course enrollment required")
    return lesson


def lesson_detail(lesson: Lesson) -> LessonDetail:
    return LessonDetail.model_validate({"id": lesson.id, "position": lesson.position, "title": lesson.title,
        "description": lesson.description, "duration_seconds": lesson.duration_seconds, "is_preview": lesson.is_preview,
        "has_video": lesson.video_key is not None, "video_type": lesson.video_type, "video_size": lesson.video_size})


@app.get("/lessons/{lesson_id}", response_model=LessonDetail)
def get_lesson(lesson_id: int, db: SessionDep, user: Annotated[User | None, Depends(auth.get_optional_user)]):
    return lesson_detail(accessible_lesson(lesson_id, db, user))


@app.put("/lessons/{lesson_id}/video")
async def upload_video(lesson_id: int, request: Request, db: SessionDep, _: AdminUser):
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise services.ServiceError("LESSON_NOT_FOUND", "Lesson not found")
    directory = Path(settings.video_dir)
    directory.mkdir(parents=True, exist_ok=True)
    temporary = directory / f".{uuid4().hex}.uploading"
    limit = settings.max_video_mb * 1024 * 1024
    total = 0
    prefix = b""
    try:
        with temporary.open("xb") as output:
            async for chunk in request.stream():
                if not chunk:
                    continue
                total += len(chunk)
                if total > limit:
                    raise services.ServiceError("VIDEO_TOO_LARGE", "Video exceeds the configured size limit")
                if len(prefix) < 12:
                    prefix = (prefix + chunk)[:12]
                output.write(chunk)
        video_type = "mp4" if len(prefix) >= 8 and prefix[4:8] == b"ftyp" else "webm" if prefix.startswith(b"\x1a\x45\xdf\xa3") else None
        if video_type is None or total == 0:
            raise services.ServiceError("UNSUPPORTED_VIDEO_TYPE", "File signature is not MP4 or WebM")
        key = f"{uuid4().hex}.{video_type}"
        final = directory / key
        os.replace(temporary, final)
        old_key = lesson.video_key
        lesson.video_key, lesson.video_type, lesson.video_size = key, video_type, total
        try:
            db.commit()
        except Exception:
            db.rollback()
            final.unlink(missing_ok=True)
            raise
        if old_key:
            (directory / Path(old_key).name).unlink(missing_ok=True)
        return {"id": lesson.id, "hasVideo": True, "videoType": video_type, "videoSize": total}
    finally:
        temporary.unlink(missing_ok=True)


def file_chunks(path: Path, start: int, count: int):
    with path.open("rb") as source:
        source.seek(start)
        remaining = count
        while remaining:
            chunk = source.read(min(1024 * 1024, remaining))
            if not chunk:
                break
            remaining -= len(chunk)
            yield chunk


@app.get("/lessons/{lesson_id}/video")
def get_video(lesson_id: int, request: Request, db: SessionDep,
              user: Annotated[User | None, Depends(auth.get_optional_user)]):
    lesson = accessible_lesson(lesson_id, db, user)
    if lesson.video_key is None:
        raise services.ServiceError("VIDEO_NOT_FOUND", "Video not found")
    path = Path(settings.video_dir) / Path(lesson.video_key).name
    if not path.is_file():
        raise services.ServiceError("VIDEO_NOT_FOUND", "Video not found")
    size = path.stat().st_size
    start, end, status = 0, size - 1, 200
    requested = request.headers.get("range")
    if requested:
        try:
            unit, spec = requested.split("=", 1)
            if unit != "bytes" or "," in spec:
                raise ValueError
            left, right = spec.split("-", 1)
            if not left:
                suffix = int(right)
                if suffix < 1:
                    raise ValueError
                start = max(0, size - suffix)
            else:
                start = int(left)
                end = min(size - 1, int(right)) if right else size - 1
            if start >= size or end < start:
                raise ValueError
            status = 206
        except ValueError:
            return Response(status_code=416, headers={"Content-Range": f"bytes */{size}", "Accept-Ranges": "bytes"})
    length = end - start + 1
    headers = {"Accept-Ranges": "bytes", "Content-Length": str(length), "Cache-Control": "private, no-store"}
    if status == 206:
        headers["Content-Range"] = f"bytes {start}-{end}/{size}"
    media_type = "video/mp4" if lesson.video_type == "mp4" else "video/webm"
    return StreamingResponse(file_chunks(path, start, length), status_code=status, media_type=media_type, headers=headers)


@app.post("/courses/{course_id}/like", response_model=CourseOut)
async def like_course(course_id: str, db: SessionDep, _: CurrentUser):
    course = services.like_course(db, course_id)
    await realtime.broadcasts.publish_course(db, course_id)
    return course


@app.post("/students", response_model=StudentOut, status_code=201)
def create_student(data: StudentIn, db: SessionDep, _: AdminUser):
    return services.create_student(db, name=data.name, email=str(data.email))


@app.post("/enrollments", response_model=EnrollmentOut, status_code=201)
async def create_enrollment(data: EnrollmentIn, db: SessionDep, user: CurrentUser):
    if not can_access_student(user, data.student_id):
        raise HTTPException(status_code=403, detail="Not allowed to enroll this student")
    enrollment = services.enroll(db, course_id=data.course_id, student_id=data.student_id)
    await realtime.broadcasts.publish_course(db, data.course_id)
    return enrollment


@app.get("/students/{student_id}", response_model=StudentOut)
def get_student(student_id: int, db: SessionDep, user: CurrentUser):
    if not can_access_student(user, student_id):
        raise HTTPException(status_code=403, detail="Not allowed to read this student")
    student = db.get(Student, student_id)
    if student is None:
        raise services.ServiceError("STUDENT_NOT_FOUND", "Student not found")
    return student


def enrollment_details():
    return (
        select(
            Enrollment.id,
            Enrollment.course_id,
            Enrollment.student_id,
            Enrollment.enrolled_at,
            Course.title.label("course_title"),
            Student.name.label("student_name"),
        )
        .join(Enrollment.course)
        .join(Enrollment.student)
        .order_by(Enrollment.id)
    )


@app.get("/students/{student_id}/enrollments", response_model=list[EnrollmentDetail])
def list_student_enrollments(student_id: int, db: SessionDep, user: CurrentUser):
    if not can_access_student(user, student_id):
        raise HTTPException(status_code=403, detail="Not allowed to read these enrollments")
    if db.get(Student, student_id) is None:
        raise services.ServiceError("STUDENT_NOT_FOUND", "Student not found")
    stmt = enrollment_details().where(Enrollment.student_id == student_id)
    return [dict(row._mapping) for row in db.execute(stmt).all()]


@app.get("/enrollments", response_model=list[EnrollmentDetail])
def list_enrollments(db: SessionDep, _: AdminUser):
    return [dict(row._mapping) for row in db.execute(enrollment_details()).all()]


@app.delete("/enrollments/{enrollment_id}", status_code=204)
async def delete_enrollment(enrollment_id: int, db: SessionDep, user: CurrentUser):
    enrollment = db.get(Enrollment, enrollment_id)
    if enrollment is None:
        raise services.ServiceError("ENROLLMENT_NOT_FOUND", "Enrollment not found")
    if not can_access_student(user, enrollment.student_id):
        raise HTTPException(status_code=403, detail="Not allowed to cancel this enrollment")
    course_id = enrollment.course_id
    db.delete(enrollment)
    db.commit()
    await realtime.broadcasts.publish_course(db, course_id)


@app.get("/stats/courses", response_model=list[CourseStats])
def course_stats(db: SessionDep):
    stmt = (
        select(Course.id.label("course_id"), func.count(Enrollment.id).label("enrolled"))
        .outerjoin(Enrollment)
        .group_by(Course.id)
        .order_by(func.count(Enrollment.id).desc(), Course.id)
    )
    return [dict(row._mapping) for row in db.execute(stmt).all()]
