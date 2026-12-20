"""Catalog search and recommendations with an offline demonstration mode."""
import hashlib
import math
import re
from pathlib import Path
import logging
import json
from time import perf_counter

from pydantic import BaseModel, Field

from sqlalchemy import select
from sqlalchemy.orm import Session

from config import settings
from orm_models import Course, CourseEmbedding
from services import ServiceError

logger = logging.getLogger("course_catalog.ai")


def content(course: Course) -> str:
    return f"{course.title} {course.description} {course.level}"


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def vector(value: str) -> list[float]:
    if settings.ai_mode == "live" and settings.ai_provider == "openai":
        if not settings.openai_api_key:
            raise ServiceError("AI_UNAVAILABLE", "AI service unavailable")
        try:
            from openai import OpenAI
            client = OpenAI(api_key=settings.openai_api_key, timeout=20, max_retries=1)
            return client.embeddings.create(model=settings.openai_embedding_model, input=value,
                                             dimensions=settings.embedding_dimensions).data[0].embedding
        except Exception as exc:
            raise ServiceError("AI_UNAVAILABLE", "AI service unavailable") from exc
    result = [0.0] * settings.embedding_dimensions
    for word in re.findall(r"[\w+#]+", value.lower()):
        index = int(digest(word)[:12], 16) % len(result)
        result[index] += 1
    return result


def model_name() -> str:
    base = settings.openai_embedding_model if settings.ai_mode == "live" and settings.ai_provider == "openai" else "mock-hashed-words"
    return f"{base}:{settings.embedding_dimensions}"


def reindex(db: Session) -> int:
    count = 0
    for course in db.scalars(select(Course)):
        value = content(course)
        entry = db.get(CourseEmbedding, course.id)
        if entry and entry.content_hash == digest(value) and entry.model == model_name():
            continue
        values = vector(value)
        if entry is None:
            entry = CourseEmbedding(course_id=course.id)
            db.add(entry)
        entry.model, entry.content_hash, entry.embedding = model_name(), digest(value), values
        count += 1
    db.commit()
    return count


def similarity(a: list[float], b: list[float]) -> float:
    if len(a) != len(b):
        return 0.0
    denominator = math.sqrt(sum(x*x for x in a) * sum(y*y for y in b))
    return sum(x*y for x, y in zip(a, b)) / denominator if denominator else 0.0


def similar(db: Session, course_id: str, limit: int) -> list[dict]:
    source = db.get(CourseEmbedding, course_id)
    if source is None or source.model != model_name():
        return []
    rows = db.execute(select(Course, CourseEmbedding).join(CourseEmbedding).where(
        Course.id != course_id, CourseEmbedding.model == model_name())).all()
    ranked = [{"courseId": course.id, "title": course.title,
               "score": round(similarity(source.embedding, entry.embedding), 4)}
              for course, entry in rows]
    return sorted(ranked, key=lambda row: (-row["score"], row["courseId"]))[:limit]


def search(db: Session, query: str, limit: int) -> list[dict]:
    query_vector = vector(query)
    rows = db.execute(select(Course, CourseEmbedding).join(CourseEmbedding)).all()
    results = [{"courseId": course.id, "title": course.title,
                "score": round(similarity(query_vector, entry.embedding), 4)}
               for course, entry in rows if entry.model == model_name()]
    return sorted((row for row in results if row["score"] >= settings.search_min_score),
                  key=lambda row: (-row["score"], row["courseId"]))[:limit]


class Recommendation(BaseModel):
    courseId: str
    reason: str = Field(max_length=300)


class Recommendations(BaseModel):
    recommendations: list[Recommendation] = Field(min_length=1, max_length=5)


def recommend(db: Session, interests: str, excluded: set[str]) -> dict:
    candidates = [row for row in search(db, interests, 10) if row["courseId"] not in excluded][:5]
    if not candidates:
        return {"recommendations": [], "mode": settings.ai_mode, "model": model_name()}
    if settings.ai_mode == "mock":
        data = Recommendations(recommendations=[Recommendation(courseId=r["courseId"], reason=f"Related to {interests[:180]}") for r in candidates])
    allowed = {r["courseId"] for r in candidates}
    if settings.ai_mode == "live":
        data = None
        for _attempt in range(2):
            try:
                candidate_data = live_response(interests, candidates, Recommendations)
            except ServiceError as error:
                if error.code == "AI_BAD_RESPONSE" and _attempt == 0:
                    continue
                raise
            ids = [r.courseId for r in candidate_data.recommendations]
            if len(ids) == len(set(ids)) and set(ids) <= allowed:
                data = candidate_data
                break
        if data is None:
            raise ServiceError("AI_BAD_RESPONSE", "AI service returned an invalid response")
    ids = [r.courseId for r in data.recommendations]
    if len(ids) != len(set(ids)) or not set(ids) <= allowed:
        raise ServiceError("AI_BAD_RESPONSE", "AI service returned an invalid response")
    return {**data.model_dump(), "mode": settings.ai_mode, "model": model_name()}


def live_response(question: str, candidates: list[dict], schema):
    if settings.ai_provider == "gemini":
        if not settings.gemini_api_key:
            raise ServiceError("AI_UNAVAILABLE", "AI service unavailable")
        try:
            from google import genai
            client = genai.Client(api_key=settings.gemini_api_key, http_options={"timeout": 20000})
            prompt = (Path(__file__).parent / "prompts" / "advisor.md").read_text(encoding="utf-8")
            started = perf_counter()
            models = list(dict.fromkeys([settings.gemini_model, "gemini-3.6-flash"]))
            last_error = None
            for model in models:
                try:
                    response = client.models.generate_content(
                        model=model,
                        contents=[prompt, json.dumps({"question": question, "courses": candidates}, ensure_ascii=False)],
                        config={"response_mime_type": "application/json", "response_schema": schema},
                    )
                    if not response.text:
                        raise ServiceError("AI_BAD_RESPONSE", "AI service returned an invalid response")
                    result = schema.model_validate_json(response.text)
                    logger.info("AI response provider=gemini model=%s duration_ms=%d", model,
                                int((perf_counter() - started) * 1000))
                    return result
                except ServiceError:
                    raise
                except Exception as exc:
                    last_error = exc
                    logger.warning("AI request failed provider=gemini model=%s error_type=%s", model, type(exc).__name__)
            raise ServiceError("AI_UNAVAILABLE", "AI service unavailable") from last_error
        except ServiceError:
            raise
        except Exception as exc:
            logger.warning("AI request failed provider=gemini model=%s error_type=%s", settings.gemini_model, type(exc).__name__)
            raise ServiceError("AI_UNAVAILABLE", "AI service unavailable") from exc
    if not settings.openai_api_key:
        raise ServiceError("AI_UNAVAILABLE", "AI service unavailable")
    try:
        from openai import OpenAI
        client = OpenAI(api_key=settings.openai_api_key, timeout=20, max_retries=1)
        prompt = (Path(__file__).parent / "prompts" / "advisor.md").read_text(encoding="utf-8")
        started = perf_counter()
        response = client.responses.parse(model=settings.openai_model, max_output_tokens=800,
            input=[{"role": "system", "content": prompt},
                   {"role": "user", "content": json.dumps({"question": question, "courses": candidates}, ensure_ascii=False)}], text_format=schema)
        usage = response.usage
        logger.info("AI response model=%s duration_ms=%d input_tokens=%s output_tokens=%s", settings.openai_model,
            int((perf_counter() - started) * 1000), getattr(usage, "input_tokens", None), getattr(usage, "output_tokens", None))
        if response.output_parsed is None:
            raise ServiceError("AI_BAD_RESPONSE", "AI service returned an invalid response")
        return response.output_parsed
    except ServiceError:
        raise
    except Exception as exc:
        logger.warning("AI request failed model=%s error_type=%s", settings.openai_model, type(exc).__name__)
        raise ServiceError("AI_UNAVAILABLE", "AI service unavailable") from exc


class Answer(BaseModel):
    answer: str


def answer(db: Session, question: str) -> dict:
    sources = search(db, question, 4)
    if not sources and settings.ai_mode == "mock":
        return {"answer": "There are no suitable courses in the catalog", "sources": []}
    if settings.ai_mode == "mock":
        result = Answer(answer="Courses related to your question: " + ", ".join(s["title"] for s in sources))
    else:
        source_ids = [s["courseId"] for s in sources]
        if not source_ids:
            source_ids = list(db.scalars(select(Course.id).order_by(Course.title).limit(12)))
        courses = {course.id: course for course in db.scalars(select(Course).where(Course.id.in_(source_ids)))}
        public_sources = [{"courseId": item["courseId"], "title": courses[item["courseId"]].title,
            "description": courses[item["courseId"]].description, "credits": courses[item["courseId"]].credits,
            "level": courses[item["courseId"]].level, "score": item["score"]} for item in sources if item["courseId"] in courses]
        result = live_response(question, public_sources, Answer)
    return {"answer": result.answer, "sources": sources}
