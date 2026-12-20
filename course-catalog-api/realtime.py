"""Single-process WebSocket tickets and course counter broadcasts."""
from collections import defaultdict
from secrets import token_urlsafe
from time import monotonic

from fastapi import WebSocket
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from orm_models import Course, Enrollment

_TICKET_LIFETIME = 60
_tickets: dict[str, tuple[int, float]] = {}


def issue_ticket(user_id: int) -> str:
    now = monotonic()
    for key, (_, expires) in list(_tickets.items()):
        if expires <= now:
            _tickets.pop(key, None)
    ticket = token_urlsafe(32)
    _tickets[ticket] = (user_id, now + _TICKET_LIFETIME)
    return ticket


def consume_ticket(ticket: str | None) -> int | None:
    if not ticket:
        return None
    record = _tickets.pop(ticket, None)
    if record is None or record[1] <= monotonic():
        return None
    return record[0]


class CourseBroadcasts:
    def __init__(self):
        self.connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, course_id: str, websocket: WebSocket):
        await websocket.accept()
        self.connections[course_id].add(websocket)

    def disconnect(self, course_id: str, websocket: WebSocket):
        group = self.connections.get(course_id)
        if group is not None:
            group.discard(websocket)
            if not group:
                self.connections.pop(course_id, None)

    async def publish_course(self, db: Session, course_id: str):
        course = db.get(Course, course_id)
        if course is None:
            return
        count = db.scalar(select(func.count(Enrollment.id)).where(Enrollment.course_id == course_id)) or 0
        message = {"type": "course.updated", "courseId": course_id, "likes": course.likes, "enrolledCount": count}
        for websocket in tuple(self.connections.get(course_id, ())):
            try:
                await websocket.send_json(message)
            except Exception:
                self.disconnect(course_id, websocket)


broadcasts = CourseBroadcasts()
