from sqlalchemy import inspect

import orm_models  # noqa: F401
from db import Base, engine

inspector = inspect(engine)
for table_name, table in Base.metadata.tables.items():
    print(f"[{table_name}]")
    actual = inspector.get_check_constraints(table_name) + inspector.get_unique_constraints(table_name)
    actual += inspector.get_foreign_keys(table_name) + inspector.get_indexes(table_name)
    for item in actual:
        print(" ", item.get("name"))
    print(" expected:", sorted(x.name for x in table.constraints if x.name))
