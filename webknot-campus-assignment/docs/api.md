# API Design

## Colleges

- **POST /colleges**
  - `{ "name": "XYZ College" }`
- **GET /colleges**

## Students

- **POST /students**
  - `{ "name": "Alice", "email": "alice@example.com", "college_id": 1 }`
- **GET /students/:id/registrations**

## Events

- **POST /events**
  - `{ "title": "Hackathon", "type": "Workshop", "start_at": "2025-09-10T10:00:00Z", "college_id": 1 }`
- \*\*GET /events`
- \*\*GET /events/:id`

## Registrations

- **POST /events/:id/register**
  - `{ "student_id": 1 }`

## Attendance

- **POST /events/:id/attendance**
  - `{ "student_id": 1, "status": "present" }`
- \*\*GET /events/:id/attendance`

## Feedback

- **POST /events/:id/feedback**
  - `{ "student_id": 1, "rating": 5 }`
- \*\*GET /events/:id/feedback`

## Reports

- **GET /reports/event-popularity**
- **GET /reports/student-participation/:student_id**
- **GET /reports/top-students**
- **GET /reports/events?type=Workshop**
- \*\*GET /reports/event-stats?type=...&college_id=...`
