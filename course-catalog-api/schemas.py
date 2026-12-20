from datetime import datetime

from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class CourseOut(CamelModel):
    id: str
    title: str
    description: str
    credits: int
    is_elective: bool
    likes: int
    level: str
    enrolled_count: int = 0
    lessons_count: int = 0
    duration_seconds: int = 0


class LessonSummary(CamelModel):
    id: int
    position: int
    title: str
    duration_seconds: int
    is_preview: bool


class CourseCreate(CamelModel):
    id: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=64)
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(max_length=2000)
    credits: int = Field(gt=0)
    is_elective: bool = False
    level: Literal["beginner", "intermediate", "advanced"]


class CourseUpdate(CamelModel):
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(max_length=2000)
    credits: int = Field(gt=0)
    is_elective: bool
    level: Literal["beginner", "intermediate", "advanced"]


class LessonCreate(CamelModel):
    position: int = Field(ge=1)
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    duration_seconds: int = Field(ge=1, le=21600)
    is_preview: bool = False


class LessonUpdate(CamelModel):
    position: int = Field(ge=1)
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    duration_seconds: int = Field(ge=1, le=21600)
    is_preview: bool = False


class LessonDetail(LessonSummary):
    description: str
    has_video: bool
    video_type: str | None = None
    video_size: int | None = None


class StudentIn(CamelModel):
    name: str = Field(min_length=2)
    email: EmailStr


class StudentOut(StudentIn):
    id: int


class EnrollmentIn(CamelModel):
    course_id: str
    student_id: int


class EnrollmentOut(EnrollmentIn):
    id: int
    enrolled_at: datetime


class EnrollmentDetail(EnrollmentOut):
    course_title: str
    student_name: str


class CourseStats(CamelModel):
    course_id: str
    enrolled: int


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(CamelModel):
    id: int
    email: EmailStr
    role: str
    student_id: int | None


class RegistrationIn(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=15, max_length=128)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Name must contain at least two characters")
        return value
