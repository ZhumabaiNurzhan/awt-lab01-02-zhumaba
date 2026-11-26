"""Compare failed-login timing for a known and an unknown e-mail."""

import statistics
import time

import httpx

BASE = "http://localhost:8000"
ATTEMPTS = 40


def median_ms(client: httpx.Client, email: str) -> float:
    elapsed = []
    for _ in range(ATTEMPTS):
        start = time.perf_counter()
        response = client.post(
            f"{BASE}/auth/login",
            data={"username": email, "password": "always-the-wrong-password"},
        )
        response.raise_for_status() if response.status_code not in (401,) else None
        elapsed.append((time.perf_counter() - start) * 1000)
    return statistics.median(elapsed)


with httpx.Client(timeout=10) as client:
    print(f"wrong password, {ATTEMPTS} requests per case")
    print(f"unknown e-mail  median {median_ms(client, 'nobody@example.com'):7.1f} ms")
    print(f"known e-mail    median {median_ms(client, 'aigerim@example.com'):7.1f} ms")
