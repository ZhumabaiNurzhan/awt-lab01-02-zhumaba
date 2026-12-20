from typing import Annotated
from datetime import datetime
from collections import defaultdict
from types import SimpleNamespace

import strawberry
from graphql import GraphQLError
from fastapi import Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from strawberry.extensions import (
    DisableIntrospection,
    MaskErrors,
    MaxAliasesLimiter,
    QueryDepthLimiter,
)
from strawberry.fastapi import BaseContext, GraphQLRouter
from strawberry.dataloader import DataLoader
from strawberry.permission import BasePermission
from strawberry.types import Info

import services
from auth import can_access_student, get_optional_user
from db import get_db
from config import settings
from models import User
from orm_models import Course, Enrollment, Lesson, Student
import learning


def check_limit(limit: int) -> int:
    if limit < 1 or limit > 100:
        raise GraphQLError("limit must be between 1 and 100")
    return limit


def parse_id(value: strawberry.ID) -> int:
    try:
        return int(value)
    except ValueError:
        raise GraphQLError(f"Invalid ID: {value!r}") from None


def should_mask(error: GraphQLError) -> bool:
    """Mask unexpected resolver exceptions but preserve query and input errors."""
    original = error.original_error
    return original is not None and not isinstance(original, GraphQLError)


class Context(BaseContext):
    def __init__(self, db: Session, user: User | None):
        super().__init__()
        self.db = db
        self.user = user
        self.courses_by_id = batch_loader(db, Course.id)
        self.students_by_id = batch_loader(db, Student.id)
        self.enrollments_by_course = batch_loader(db, Enrollment.course_id, many=True)
        self.enrollments_by_student = batch_loader(db, Enrollment.student_id, many=True)
        self.progress_loader = self.make_progress_loader()
        self.course_lessons = self.make_course_lessons_loader()
        self.course_stats = self.make_course_stats_loader()

    def make_course_lessons_loader(self) -> DataLoader:
        async def load(ids: list[str]) -> list[list[Lesson]]:
            rows = self.db.scalars(select(Lesson).where(Lesson.course_id.in_(ids), Lesson.video_key.is_not(None)).order_by(Lesson.position, Lesson.id)).all()
            grouped: dict[str, list[Lesson]] = defaultdict(list)
            for row in rows:
                grouped[row.course_id].append(row)
            return [grouped[key] for key in ids]
        return DataLoader(load_fn=load)

    def make_course_stats_loader(self) -> DataLoader:
        async def load(ids: list[str]) -> list[dict]:
            enrolled = dict(self.db.execute(select(Enrollment.course_id, func.count(Enrollment.id)).where(
                Enrollment.course_id.in_(ids)).group_by(Enrollment.course_id)).all())
            lesson_rows = self.db.execute(select(Lesson.course_id, func.count(Lesson.id),
                func.coalesce(func.sum(Lesson.duration_seconds), 0)).where(
                Lesson.course_id.in_(ids), Lesson.video_key.is_not(None)).group_by(Lesson.course_id)).all()
            lessons = {row[0]: (row[1], row[2]) for row in lesson_rows}
            return [{"enrolledCount": enrolled.get(key, 0), "lessonsCount": lessons.get(key, (0, 0))[0],
                     "durationSeconds": lessons.get(key, (0, 0))[1]} for key in ids]
        return DataLoader(load_fn=load)

    def make_progress_loader(self) -> DataLoader:
        async def load(keys: list[tuple[int, int, str]]) -> list[dict]:
            entries = [SimpleNamespace(id=entry_id, student_id=student_id, course_id=course_id)
                for entry_id, student_id, course_id in keys]
            values = learning.enrollment_progress(self.db, entries)
            return [values.get(entry_id, {"percent": 0, "completedLessons": 0, "totalLessons": 0, "nextLessonId": None})
                for entry_id, _, _ in keys]
        return DataLoader(load_fn=load)


def get_context(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User | None, Depends(get_optional_user)],
) -> Context:
    return Context(db, user)


class IsAuthenticated(BasePermission):
    message = "Authentication required"

    def has_permission(self, source, info: Info, **kwargs) -> bool:
        return info.context.user is not None


class IsAdmin(BasePermission):
    message = "Admin role required"

    def has_permission(self, source, info: Info, **kwargs) -> bool:
        user = info.context.user
        return user is not None and user.role == "admin"


class IsSelfOrAdmin(BasePermission):
    message = "Not allowed to read this field"

    def has_permission(self, source, info: Info, **kwargs) -> bool:
        user = info.context.user
        return user is not None and can_access_student(user, int(source.id))


def batch_loader(db: Session, column, many: bool = False) -> DataLoader:
    """Batch relation lookups and restore the result order to match the keys."""
    model = column.class_

    async def load(keys: list) -> list:
        rows = db.scalars(select(model).where(column.in_(keys))).all()
        groups = defaultdict(list)
        for row in rows:
            groups[getattr(row, column.key)].append(row)
        if many:
            return [groups[key] for key in keys]
        return [groups[key][0] if groups[key] else None for key in keys]

    return DataLoader(load_fn=load)


@strawberry.type(name="Course")
class CourseType:
    id: strawberry.ID
    title: str
    description: str
    credits: int
    is_elective: bool
    likes: int
    level: str

    @strawberry.field
    async def enrolled_count(self, info: Info) -> int:
        return (await info.context.course_stats.load(str(self.id)))["enrolledCount"]

    @strawberry.field
    async def lessons_count(self, info: Info) -> int:
        return (await info.context.course_stats.load(str(self.id)))["lessonsCount"]

    @strawberry.field
    async def duration_seconds(self, info: Info) -> int:
        return (await info.context.course_stats.load(str(self.id)))["durationSeconds"]

    @strawberry.field
    async def lessons(self, info: Info) -> list["LessonType"]:
        rows = await info.context.course_lessons.load(str(self.id))
        return [LessonType(id=row.id, position=row.position, title=row.title,
            duration_seconds=row.duration_seconds, is_preview=row.is_preview) for row in rows]

    @strawberry.field
    async def enrollments(self, info: Info) -> list["EnrollmentType"]:
        if info.context.user is None or info.context.user.role != "admin":
            raise GraphQLError("Admin role required")
        return await info.context.enrollments_by_course.load(str(self.id))


@strawberry.type(name="Lesson")
class LessonType:
    id: int
    position: int
    title: str
    duration_seconds: int
    is_preview: bool


@strawberry.type(name="Student")
class StudentType:
    id: strawberry.ID
    name: str
    email: str | None = strawberry.field(permission_classes=[IsSelfOrAdmin])
    @strawberry.field
    async def enrollments(self, info: Info) -> list["EnrollmentType"]:
        if info.context.user is None or not can_access_student(info.context.user, int(self.id)):
            raise GraphQLError("Not allowed to read these enrollments")
        return await info.context.enrollments_by_student.load(int(self.id))


@strawberry.type(name="Enrollment")
class EnrollmentType:
    id: strawberry.ID
    enrolled_at: datetime
    course_id: strawberry.Private[str]
    student_id: strawberry.Private[int]

    @strawberry.field
    async def progress(self, info: Info) -> "ProgressType":
        if info.context.user is None or not can_access_student(info.context.user, self.student_id):
            raise GraphQLError("Not allowed to read this progress")
        data = await info.context.progress_loader.load((int(self.id), self.student_id, self.course_id))
        return ProgressType(percent=data["percent"], completed_lessons=data["completedLessons"], total_lessons=data["totalLessons"], next_lesson_id=data["nextLessonId"])

    @strawberry.field
    async def course(self, info: Info) -> CourseType:
        return await info.context.courses_by_id.load(self.course_id)

    @strawberry.field
    async def student(self, info: Info) -> StudentType:
        return await info.context.students_by_id.load(self.student_id)


@strawberry.type
class UserError:
    code: str
    message: str


@strawberry.type
class ProgressType:
    percent: int
    completed_lessons: int
    total_lessons: int
    next_lesson_id: int | None


@strawberry.type(name="User")
class UserType:
    id: strawberry.ID
    email: str
    role: str


@strawberry.input
class EnrollInput:
    course_id: strawberry.ID
    student_id: strawberry.ID


@strawberry.type
class EnrollPayload:
    enrollment: EnrollmentType | None = None
    user_errors: list[UserError] = strawberry.field(default_factory=list)


@strawberry.type
class LikePayload:
    course: CourseType | None = None
    user_errors: list[UserError] = strawberry.field(default_factory=list)


def as_user_errors(err: services.ServiceError) -> list[UserError]:
    return [UserError(code=err.code, message=err.message)]


@strawberry.type
class Query:
    @strawberry.field(permission_classes=[IsAuthenticated])
    def me(self, info: Info) -> UserType:
        return info.context.user

    @strawberry.field
    def courses(
        self, info: Info, is_elective: bool | None = None, limit: int = 20
    ) -> list[CourseType]:
        limit = check_limit(limit)
        stmt = select(Course).order_by(Course.likes.desc(), Course.id).limit(limit)
        if is_elective is not None:
            stmt = stmt.where(Course.is_elective == is_elective)
        return info.context.db.scalars(stmt).all()

    @strawberry.field
    def course(self, info: Info, id: strawberry.ID) -> CourseType | None:
        return info.context.db.get(Course, str(id))

    @strawberry.field(permission_classes=[IsAdmin])
    def students(self, info: Info, limit: int = 20) -> list[StudentType]:
        stmt = select(Student).order_by(Student.id).limit(check_limit(limit))
        return info.context.db.scalars(stmt).all()

    @strawberry.field
    def student(self, info: Info, id: strawberry.ID) -> StudentType | None:
        student_id = parse_id(id)
        if info.context.user is None or not can_access_student(info.context.user, student_id):
            raise GraphQLError("Not allowed to read this student")
        return info.context.db.get(Student, student_id)

    @strawberry.field
    def enrollments(self, info: Info, limit: int = 20) -> list[EnrollmentType]:
        if info.context.user is None or info.context.user.role != "admin":
            raise GraphQLError("Admin role required")
        stmt = select(Enrollment).order_by(Enrollment.id).limit(check_limit(limit))
        return info.context.db.scalars(stmt).all()


@strawberry.type
class Mutation:
    @strawberry.mutation
    def enroll(self, info: Info, input: EnrollInput) -> EnrollPayload:
        user = info.context.user
        if user is None:
            raise GraphQLError("Authentication required")
        student_id = parse_id(input.student_id)
        if not can_access_student(user, student_id):
            raise GraphQLError("Not allowed to enroll this student")
        try:
            enrollment = services.enroll(
                info.context.db, str(input.course_id), student_id
            )
        except services.ServiceError as err:
            return EnrollPayload(user_errors=as_user_errors(err))
        return EnrollPayload(enrollment=enrollment)

    @strawberry.mutation
    def like_course(self, info: Info, id: strawberry.ID) -> LikePayload:
        if info.context.user is None:
            raise GraphQLError("Authentication required")
        try:
            course = services.like_course(info.context.db, str(id))
        except services.ServiceError as err:
            return LikePayload(user_errors=as_user_errors(err))
        return LikePayload(course=course)


extensions = [
    QueryDepthLimiter(max_depth=5),
    MaxAliasesLimiter(max_alias_count=10),
    MaskErrors(should_mask_error=should_mask),
]
if not settings.graphql_introspection or settings.environment == "production":
    extensions.append(DisableIntrospection())

schema = strawberry.Schema(query=Query, mutation=Mutation, extensions=extensions)
graphql_app = GraphQLRouter(schema, context_getter=get_context)
