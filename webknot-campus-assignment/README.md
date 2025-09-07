Campus Event Management System

Node.js + Express for the backend
SQLite for database (easier to setup than MySQL)
Just REST APIs, no frontend

Runs on http://localhost:3000

The database

Made tables for colleges, students, events, registrations, attendance, and feedback. Pretty straightforward design.

POST /events - make a new event
GET /events - see all events
POST /events/:id/register - student registers
POST /events/:id/attendance - mark if they showed up
POST /events/:id/feedback - student gives rating
GET /reports/event-popularity - which events got most signups
GET /reports/student-participation - how active students are
GET /reports/top-students - most active students
GET /reports/event-stats/:id - detailed stats for an event

#Testing it Run the seed command first to get some data, then:
#npm run seed

Check what events exist - GET /events
Register student ID 1 for event ID 1 - POST /events/1/register with {"student_id": 1}
Mark them present - POST /events/1/attendance with {"student_id": 1, "status": "present"}
They give feedback - POST /events/1/feedback with {"student_id": 1, "rating": 4, "comments": "good event"}
Check reports - GET /reports/event-popularity

#For test case refer the scrrenshots i have uploaded in the screen shot folder

#For table structure you can refer ER-diagram.md file
