import httpx

URL = "http://localhost:8000/graphql"


def enroll(course_id: str, student_id: str) -> str:
    return (
        "mutation { enroll(input: "
        f'{{courseId: "{course_id}", studentId: "{student_id}"}}) '
        "{ enrollment { id } userErrors { code } } }"
    )


def first_error(data) -> str:
    return data["errors"][0]["message"].split(". Did you")[0]


def sorted_limited_courses(data) -> str:
    courses = data["data"]["courses"]
    expected_order = sorted(courses, key=lambda course: (-course["likes"], course["id"]))
    return str(len(courses) == 2 and courses == expected_order)


def student_enrollments_match_rest(data) -> str:
    graphql_ids = sorted(str(item["id"]) for item in data["data"]["student"]["enrollments"])
    rest = httpx.get(f"http://localhost:8000/students/2/enrollments")
    rest.raise_for_status()
    rest_ids = sorted(str(item["id"]) for item in rest.json())
    return str(graphql_ids == rest_ids)


CASES = [
    ("courses(limit: 2)", "{ courses(limit: 2) { id likes } }", sorted_limited_courses, "True"),
    ('course(id: "api-design")', '{ course(id: "api-design") { title } }', lambda d: d["data"]["course"]["title"], "API Design: REST vs GraphQL"),
    ('course(id: "nope")', '{ course(id: "nope") { title } }', lambda d: str(d["data"]["course"]), "None"),
    ("student(id: 2) -> courses", "{ student(id: 2) { enrollments { id } } }", student_enrollments_match_rest, "True"),
    ("enroll twice", enroll("ai-integration", "3"), lambda d: d["data"]["enroll"]["userErrors"][0]["code"], "ALREADY_ENROLLED"),
    ("enroll: unknown course", enroll("nope", "3"), lambda d: d["data"]["enroll"]["userErrors"][0]["code"], "COURSE_NOT_FOUND"),
    ("enroll: unknown student", enroll("web-security", "999"), lambda d: d["data"]["enroll"]["userErrors"][0]["code"], "STUDENT_NOT_FOUND"),
    ("unknown field", '{ course(id: "api-design") { titel } }', first_error, "Cannot query field 'titel' on type 'Course'"),
]

failed = 0
for title, query, pick, expected in CASES:
    data = httpx.post(URL, json={"query": query}).json()
    try:
        actual = pick(data)
    except (KeyError, IndexError, TypeError):
        actual = "?"
    ok = actual == expected
    failed += not ok
    print(f"{'ok  ' if ok else 'FAIL'} {title:<25} {actual}")
print(f"{len(CASES) - failed} of {len(CASES)} as expected")
