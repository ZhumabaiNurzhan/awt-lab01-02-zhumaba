from sqlalchemy import text

from db import engine

with engine.connect() as connection:
    row = connection.execute(text("SELECT current_database(), current_user, version()")).one()
    print(f"database={row[0]} user={row[1]} server={row[2]}")
