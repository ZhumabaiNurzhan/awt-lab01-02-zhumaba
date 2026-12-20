"""Populate repeatable lesson metadata for the bundled demonstration clip."""
import os
import shutil
from pathlib import Path

from sqlalchemy import select

from db import SessionLocal
from orm_models import Lesson

ROOT = Path(__file__).resolve().parent
VIDEO_DIR = Path(os.environ.get("VIDEO_DIR", ROOT / "videos"))
COURSES = ["modern-frontend", "backend-fastapi", "databases-postgresql"]
TITLES = ["Introduction", "Core concepts", "Practice and review"]


def seed_lessons(db) -> int:
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    count = 0
    for course_id in COURSES:
        clip = {"modern-frontend": "frontend", "backend-fastapi": "backend", "databases-postgresql": "database"}[course_id]
        source = ROOT / "seed" / f"{clip}.mp4"
        target = VIDEO_DIR / f"demo-{clip}.mp4"
        if not target.exists():
            shutil.copyfile(source, target)
        for position, title in enumerate(TITLES, 1):
            exists = db.scalar(select(Lesson).where(Lesson.course_id == course_id, Lesson.position == position))
            if exists is not None:
                if exists.video_key == "demo-sample.mp4":
                    exists.video_key = target.name
                    exists.video_size = target.stat().st_size
                    exists.duration_seconds = 12
                continue
            db.add(Lesson(course_id=course_id, position=position, title=title,
                          description=f"{title} for {course_id}.", duration_seconds=12,
                          is_preview=position == 1, video_key=target.name, video_type="mp4", video_size=target.stat().st_size))
            count += 1
    db.commit()
    return count


if __name__ == "__main__":
    with SessionLocal() as db:
        print(f"Added lessons: {seed_lessons(db)}")
