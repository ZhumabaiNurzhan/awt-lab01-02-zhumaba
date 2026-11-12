from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from db import get_db
from orm_models import Course, Enrollment, Student
from schemas import CourseOut, CourseStats, EnrollmentDetail, EnrollmentIn, EnrollmentOut, StudentIn, StudentOut

app = FastAPI(title="Course Catalog API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"], allow_methods=["*"], allow_headers=["*"])


def commit_or_raise(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
        errors = {
            "students_email_key": (409, "Student with this email already exists"),
            "enrollments_course_id_student_id_key": (409, "Student is already enrolled in this course"),
            "enrollments_course_id_fkey": (404, "Course not found"),
            "enrollments_student_id_fkey": (404, "Student not found"),
        }
        if constraint in errors:
            status, detail = errors[constraint]
            raise HTTPException(status_code=status, detail=detail) from exc
        raise


@app.get("/")
def read_root():
    return {"message": "Course Catalog API is running"}


@app.get("/courses", response_model=list[CourseOut])
def list_courses(is_elective: bool | None = None, level: str | None = None, sort: str = "popular", page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
    stmt = select(Course)
    if is_elective is not None:
        stmt = stmt.where(Course.is_elective == is_elective)
    if level:
        stmt = stmt.where(Course.level == level)
    stmt = stmt.order_by(Course.title.asc()) if sort == "title" else stmt.order_by(Course.likes.desc(), Course.id)
    return db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()


@app.get("/courses/{course_id}", response_model=CourseOut)
def get_course(course_id: str, db: Session = Depends(get_db)):
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


@app.post("/courses/{course_id}/like", response_model=CourseOut)
def like_course(course_id: str, db: Session = Depends(get_db)):
    row = db.execute(update(Course).where(Course.id == course_id).values(likes=Course.likes + 1).returning(Course)).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Course not found")
    db.commit()
    db.refresh(row)
    return row


@app.post("/students", response_model=StudentOut, status_code=201)
def create_student(data: StudentIn, db: Session = Depends(get_db)):
    student = Student(name=data.name, email=str(data.email))
    db.add(student)
    commit_or_raise(db)
    db.refresh(student)
    return student


@app.post("/enrollments", response_model=EnrollmentOut, status_code=201)
def create_enrollment(data: EnrollmentIn, db: Session = Depends(get_db)):
    enrollment = Enrollment(course_id=data.course_id, student_id=data.student_id)
    db.add(enrollment)
    commit_or_raise(db)
    db.refresh(enrollment)
    return enrollment


@app.get("/enrollments", response_model=list[EnrollmentDetail])
def list_enrollments(db: Session = Depends(get_db)):
    stmt = select(Enrollment.id, Enrollment.course_id, Enrollment.student_id, Enrollment.enrolled_at, Course.title.label("course_title"), Student.name.label("student_name")).join(Enrollment.course).join(Enrollment.student).order_by(Enrollment.id)
    return [dict(row._mapping) for row in db.execute(stmt)]


@app.get("/stats/courses", response_model=list[CourseStats])
def course_stats(db: Session = Depends(get_db)):
    stmt = select(Course.id.label("course_id"), func.count(Enrollment.id).label("enrolled")).outerjoin(Enrollment).group_by(Course.id).order_by(func.count(Enrollment.id).desc(), Course.id)
    return [dict(row._mapping) for row in db.execute(stmt)]
