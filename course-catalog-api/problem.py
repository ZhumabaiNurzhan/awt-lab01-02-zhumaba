"""Render REST errors using the RFC 9457 Problem Details format."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
import logging

from services import ServiceError

BASE = "https://example.com/problems/"
logger = logging.getLogger("course_catalog.security")
PROBLEMS = {
    "EMAIL_TAKEN": (409, "email-taken", "Email already in use"),
    "ALREADY_ENROLLED": (409, "already-enrolled", "Already enrolled"),
    "COURSE_NOT_FOUND": (404, "course-not-found", "Course not found"),
    "STUDENT_NOT_FOUND": (404, "student-not-found", "Student not found"),
    "LESSON_NOT_FOUND": (404, "lesson-not-found", "Lesson not found"),
    "NOT_ENROLLED": (403, "not-enrolled", "Enrollment required"),
    "AI_UNAVAILABLE": (503, "ai-unavailable", "AI service unavailable"),
    "AI_BAD_RESPONSE": (502, "ai-bad-response", "AI service returned an invalid response"),
    "ENROLLMENT_NOT_FOUND": (404, "enrollment-not-found", "Enrollment not found"),
    "COURSE_ID_TAKEN": (409, "course-id-taken", "Course id already in use"),
    "COURSE_HAS_ENROLLMENTS": (409, "course-has-enrollments", "Course has enrollments"),
    "VIDEO_NOT_FOUND": (404, "video-not-found", "Video not found"),
    "VIDEO_TOO_LARGE": (413, "video-too-large", "Video is too large"),
    "UNSUPPORTED_VIDEO_TYPE": (415, "unsupported-video-type", "Unsupported video type"),
    "RATE_LIMITED": (429, "rate-limited", "Too many requests"),
    "DATABASE_UNAVAILABLE": (503, "database-unavailable", "Database unavailable"),
}


def problem(
    request: Request,
    status: int,
    title: str,
    detail: str | None = None,
    type: str = "about:blank",
    headers: dict | None = None,
    **extra,
) -> JSONResponse:
    body = {"type": type, "title": title, "status": status}
    if detail is not None:
        body["detail"] = detail
    body["instance"] = request.url.path
    body.update(extra)
    return JSONResponse(
        body,
        status_code=status,
        headers=headers,
        media_type="application/problem+json",
    )


def install(app: FastAPI) -> None:
    @app.exception_handler(ServiceError)
    async def on_service_error(request: Request, exc: ServiceError):
        status, slug, title = PROBLEMS[exc.code]
        return problem(request, status, title, detail=exc.message, type=BASE + slug)

    @app.exception_handler(StarletteHTTPException)
    async def on_http_error(request: Request, exc: StarletteHTTPException):
        if exc.status_code in {401, 403, 429}:
            logger.warning("access refusal status=%s path=%s", exc.status_code, request.url.path)
        phrase = HTTPStatus(exc.status_code).phrase
        detail = exc.detail if exc.detail != phrase else None
        return problem(
            request,
            exc.status_code,
            phrase,
            detail=detail,
            headers=exc.headers,
        )
