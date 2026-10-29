import os
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, EmailStr, Field

app = FastAPI(title="Course Catalog API", version="1.0.0")

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


class Course(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: int
    title: str
    description: str
    credits: int = Field(ge=1, le=30)
    is_elective: bool = Field(alias="isElective")
    likes: int = Field(default=0, ge=0)


COURSES: list[Course] = [
    Course(id=1, title="Modern Frontend: React & Next.js", description="React, Server Components, and the App Router.", credits=5, isElective=False, likes=24),
    Course(id=2, title="Backend Foundations: FastAPI", description="REST APIs with Python, FastAPI, and Pydantic.", credits=5, isElective=False, likes=19),
    Course(id=3, title="Relational Databases: PostgreSQL", description="Schema design, SQL joins, indexes, and transactions.", credits=5, isElective=False, likes=15),
    Course(id=4, title="Introduction to Machine Learning", description="Supervised learning and model evaluation.", credits=6, isElective=True, likes=18),
    Course(id=5, title="UI/UX Design Principles", description="User research and interface design systems.", credits=3, isElective=True, likes=27),
    Course(id=6, title="Cloud Computing & DevOps", description="Containers, CI/CD, and cloud deployment.", credits=5, isElective=True, likes=29),
]


class CourseQuery(BaseModel):
    search: str | None = None
    sort_by: Literal["title", "credits", "likes", "id"] = "id"
    order: Literal["asc", "desc"] = "asc"
    limit: int = Field(default=10, ge=1, le=100)
    offset: int = Field(default=0, ge=0)


class EnrollmentInput(BaseModel):
    student_name: str = Field(min_length=2, max_length=160, alias="studentName")
    email: EmailStr
    course_id: int = Field(gt=0, alias="courseId")


ENROLLMENTS: list[dict[str, object]] = []


def get_course_query(
    search: str | None = Query(default=None, min_length=1, max_length=100),
    sort_by: Literal["title", "credits", "likes", "id"] = Query(default="id", alias="sortBy"),
    order: Literal["asc", "desc"] = Query(default="asc"),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> CourseQuery:
    return CourseQuery(search=search, sort_by=sort_by, order=order, limit=limit, offset=offset)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Course Catalog API is running"}


@app.get("/courses", response_model=list[Course], response_model_by_alias=True)
def list_courses(query: CourseQuery = Depends(get_course_query)) -> list[Course]:
    courses = COURSES
    if query.search:
        term = query.search.casefold()
        courses = [
            course for course in courses
            if term in course.title.casefold() or term in course.description.casefold()
        ]
    courses = sorted(
        courses,
        key=lambda course: getattr(course, query.sort_by),
        reverse=query.order == "desc",
    )
    return courses[query.offset : query.offset + query.limit]


@app.get("/courses/{course_id}", response_model=Course, response_model_by_alias=True)
def read_course(course_id: int) -> Course:
    for course in COURSES:
        if course.id == course_id:
            return course
    raise HTTPException(status_code=404, detail="Course not found")


@app.post("/enrollments", status_code=status.HTTP_201_CREATED)
def create_enrollment(payload: EnrollmentInput) -> dict[str, object]:
    if not any(course.id == payload.course_id for course in COURSES):
        raise HTTPException(status_code=404, detail="Course not found")

    duplicate = any(
        enrollment["email"] == str(payload.email)
        and enrollment["courseId"] == payload.course_id
        for enrollment in ENROLLMENTS
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Already enrolled in this course")

    enrollment: dict[str, object] = {
        "id": len(ENROLLMENTS) + 1,
        "studentName": payload.student_name,
        "email": str(payload.email),
        "courseId": payload.course_id,
    }
    ENROLLMENTS.append(enrollment)
    return enrollment
