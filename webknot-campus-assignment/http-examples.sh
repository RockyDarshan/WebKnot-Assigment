# Sample cURL commands

# 1) Health
curl -s http://localhost:3000/

# 2) List colleges
curl -s http://localhost:3000/colleges

# 3) Create an event (replace college_id if needed)
curl -s -X POST http://localhost:3000/events -H "Content-Type: application/json" -d '{
  "college_id": 1,
  "title": "Node.js Hands-on",
  "type": "Workshop",
  "start_at": "2025-09-07T08:30:00.000Z",
  "venue": "Lab 1"
}'

# 4) Register a student to an event (student_id=1, event_id=1)
curl -s -X POST http://localhost:3000/events/1/register -H "Content-Type: application/json" -d '{
  "student_id": 1
}'

# 5) Mark attendance
curl -s -X POST http://localhost:3000/events/1/attendance -H "Content-Type: application/json" -d '{
  "student_id": 1,
  "status": "present"
}'

# 6) Submit feedback
curl -s -X POST http://localhost:3000/events/1/feedback -H "Content-Type: application/json" -d '{
  "student_id": 1,
  "rating": 5,
  "comment": "Awesome workshop!"
}'

# 7) Reports
curl -s http://localhost:3000/reports/event-popularity | jq .
curl -s http://localhost:3000/reports/student-participation/1 | jq .
curl -s http://localhost:3000/reports/top-students | jq .
curl -s "http://localhost:3000/reports/events?type=Workshop" | jq .
