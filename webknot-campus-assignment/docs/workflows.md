# Workflows

## Registration → Attendance → Reporting

```mermaid
sequenceDiagram
  participant Student
  participant API
  participant DB

  Student->>API: POST /events/:id/register
  API->>DB: insert into registrations
  DB-->>API: OK
  API-->>Student: Registered

  Student->>API: POST /events/:id/attendance
  API->>DB: insert/update attendance
  DB-->>API: OK
  API-->>Student: Attendance marked

  Student->>API: POST /events/:id/feedback
  API->>DB: insert/update feedback
  DB-->>API: OK
  API-->>Student: Feedback saved

  Student->>API: GET /reports/event-stats
  API->>DB: aggregate query
  DB-->>API: stats rows
  API-->>Student: JSON report
```
