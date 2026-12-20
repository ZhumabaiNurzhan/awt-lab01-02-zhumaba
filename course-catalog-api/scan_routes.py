"""Scan documented REST routes as anonymous, student, and admin."""

import re

import httpx

BASE = "http://localhost:8000"
SKIP = {"/auth/login", "/graphql"}


def login(client: httpx.Client, email: str, password: str) -> str:
    response = client.post(f"{BASE}/auth/login", data={"username": email, "password": password})
    response.raise_for_status()
    return response.json()["access_token"]


with httpx.Client(timeout=10) as client:
    roles = {
        "anonymous": None,
        "student": login(client, "aigerim@example.com", "aigerim-demo-pass"),
        "admin": login(client, "admin@example.com", "admin-demo-password"),
    }
    paths = client.get(f"{BASE}/openapi.json").json()["paths"]
    routes = [(method.upper(), path) for path, methods in paths.items()
              for method in methods if path not in SKIP]
    open_routes = []
    print(f"{'route':<42}" + "".join(f"{role:<11}" for role in roles))
    for method, path in routes:
        url = BASE + re.sub(r"\{[^}]+\}", "0", path)
        codes = []
        for token in roles.values():
            headers = {"Authorization": f"Bearer {token}"} if token else {}
            body = {} if method == "POST" else None
            codes.append(client.request(method, url, json=body, headers=headers).status_code)
        if codes[0] not in (401, 403):
            open_routes.append(f"{method} {path}")
        print(f"{method + ' ' + path:<42}" + "".join(f"{code:<11}" for code in codes))
    print("\nopen without a token:")
    for route in open_routes:
        print("  " + route)
