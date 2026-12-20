"""Course learning progress calculations."""
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from orm_models import Course, Enrollment, Lesson, LessonProgress
from services import ServiceError


def enrollment_progress(db: Session, enrollments: list[Enrollment]) -> dict[int, dict]:
    """Calculate progress for a whole enrollment page using two batch reads."""
    if not enrollments:
        return {}
    course_ids = {entry.course_id for entry in enrollments}
    student_ids = {entry.student_id for entry in enrollments}
    lessons = db.scalars(select(Lesson).where(Lesson.course_id.in_(course_ids),
        Lesson.video_key.is_not(None)).order_by(Lesson.position, Lesson.id)).all()
    marks = set(db.execute(select(LessonProgress.student_id, LessonProgress.lesson_id).where(
        LessonProgress.student_id.in_(student_ids), LessonProgress.lesson_id.in_([lesson.id for lesson in lessons]))).all())
    by_course: dict[str, list[int]] = {}
    for lesson in lessons:
        by_course.setdefault(lesson.course_id, []).append(lesson.id)
    result = {}
    for entry in enrollments:
        ids = by_course.get(entry.course_id, [])
        completed = [lesson_id for lesson_id in ids if (entry.student_id, lesson_id) in marks]
        result[entry.id] = {"completedLessons": len(completed), "totalLessons": len(ids),
            "percent": round(100 * len(completed) / len(ids)) if ids else 0,
            "nextLessonId": next((lesson_id for lesson_id in ids if (entry.student_id, lesson_id) not in marks), None)}
    return result


def progress(db: Session, course_id: str, student_id: int | None) -> dict:
    if db.get(Course, course_id) is None:
        raise ServiceError("COURSE_NOT_FOUND", "Course not found")
    lessons = list(db.scalars(select(Lesson.id).where(Lesson.course_id == course_id,
        Lesson.video_key.is_not(None)).order_by(Lesson.position, Lesson.id)))
    enrolled = student_id is not None and db.scalar(select(Enrollment.id).where(
        Enrollment.course_id == course_id, Enrollment.student_id == student_id)) is not None
    done = set(db.scalars(select(LessonProgress.lesson_id).where(
        LessonProgress.student_id == student_id, LessonProgress.lesson_id.in_(lessons)))) if enrolled else set()
    if not enrolled:
        return {"completedLessonIds": [], "completedLessons": 0, "totalLessons": 0, "percent": 0, "nextLessonId": None}
    return {"completedLessonIds": [i for i in lessons if i in done], "completedLessons": len(done),
            "totalLessons": len(lessons), "percent": round(100 * len(done) / len(lessons)) if lessons else 0,
            "nextLessonId": next((i for i in lessons if i not in done), None)}


def mark_completed(db: Session, lesson_id: int, student_id: int | None, completed: bool) -> dict:
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise ServiceError("LESSON_NOT_FOUND", "Lesson not found")
    if student_id is None or db.scalar(select(Enrollment.id).where(
        Enrollment.course_id == lesson.course_id, Enrollment.student_id == student_id)) is None:
        raise ServiceError("NOT_ENROLLED", "Enrollment required")
    if completed:
        db.execute(insert(LessonProgress).values(student_id=student_id, lesson_id=lesson_id).on_conflict_do_nothing())
    else:
        db.execute(delete(LessonProgress).where(LessonProgress.student_id == student_id, LessonProgress.lesson_id == lesson_id))
    db.commit()
    return progress(db, lesson.course_id, student_id)
