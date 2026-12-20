FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --create-home catalog && mkdir -p /data/videos && chown catalog:catalog /data/videos
USER catalog
EXPOSE 8000
ENV VIDEO_DIR=/data/videos
CMD ["sh", "-c", "alembic upgrade head && python seed_catalog.py && python seed_lessons.py && python reindex.py && if [ \"$ENV\" != \"production\" ]; then python seed_demo.py; fi && uvicorn main:app --host 0.0.0.0 --port 8000"]
