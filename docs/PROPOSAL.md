# Course Catalog proposal

The project extends the course catalog with ordered video lessons, learning progress and recommendations. Students can explore courses and follow their progress. Administrators maintain the catalog.

## Additional features

- Similar courses use stored course vectors to help students discover related topics.
- SEO and sharing provide course metadata, social images, a sitemap and robots rules.

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js]
  Next --> API[FastAPI]
  API --> DB[(PostgreSQL)]
  API --> Video[Video volume]
  API --> AI[AI provider]
```

Course, lesson, enrollment and progress relationships are described in `ARCHITECTURE.md`. The catalog and similar-course list are public. Learning progress belongs to the signed-in student.

## Work plan

| Stage | Work |
| --- | --- |
| 10 | Catalog, registration and project foundation |
| 11 | Course administration, lessons, video and containers |
| 12 | Learning progress and live counters |
| 13 | Recommendations and mock AI |
| 14 | Search, catalog answers, extra features and checks |
| 15 | Deployment and defense |

The team should assign these tasks to actual members in `TEAM.md` and the issue board. Risks include video storage persistence, model availability and deployment configuration. Mock mode supports local demonstrations without a key.
