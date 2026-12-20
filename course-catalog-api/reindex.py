from ai_catalog import reindex
from db import SessionLocal
from services import ServiceError

if __name__ == "__main__":
    with SessionLocal() as db:
        try:
            print(f"Indexed courses: {reindex(db)}")
        except ServiceError as error:
            if error.code != "AI_UNAVAILABLE":
                raise
            print("AI embeddings were not refreshed because the live provider is unavailable")
