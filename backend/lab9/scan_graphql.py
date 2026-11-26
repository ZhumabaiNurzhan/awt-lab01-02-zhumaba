"""Probe GraphQL root and nested fields without an access token."""

import httpx

URL = "http://localhost:8000/graphql"
CASES = [
    ("Query.me", "{ me { id } }"),
    ("Query.courses", "{ courses(limit: 1) { id } }"),
    ("Query.course", '{ course(id: "nope") { id } }'),
    ("Query.students", "{ students(limit: 1) { id } }"),
    ("Query.student", '{ student(id: "0") { id } }'),
    ("Query.enrollments", "{ enrollments(limit: 1) { id } }"),
    ("Course.enrollments", '{ course(id: "modern-frontend") { enrollments { id } } }'),
    ("Student.enrollments", '{ student(id: "1") { enrollments { id } } }'),
    ("Student.email", '{ student(id: "2") { email } }'),
    ("Mutation.enroll", 'mutation { enroll(input: {courseId:"nope", studentId:"0"}) { userErrors { code } } }'),
    ("Mutation.likeCourse", 'mutation { likeCourse(id:"nope") { userErrors { code } } }'),
]

with httpx.Client(timeout=10) as client:
    for title, query in CASES:
        response = client.post(URL, json={"query": query})
        body = response.json()
        errors = "; ".join(error["message"] for error in body.get("errors", []))
        data = body.get("data")
        verdict = errors or ("open" if data is not None else "closed")
        print(f"{title:<23} {verdict}")
