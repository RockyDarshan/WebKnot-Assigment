# Database ER Diagram

```mermaid
erDiagram
    COLLEGES {
        int id PK
        string name
        string location
    }

    STUDENTS {
        int id PK
        int college_id FK
        string name
        string email
        string department
        int year
    }

    EVENTS {
        int id PK
        int college_id FK
        string title
        string type
        string start_at
        string venue
        string status
    }

    REGISTRATIONS {
        int id PK
        int student_id FK
        int event_id FK
        string registered_at
    }

    ATTENDANCE {
        int id PK
        int registration_id FK
        string status
        string marked_at
    }

    FEEDBACK {
        int id PK
        int registration_id FK
        int rating
        string comment
        string submitted_at
    }

    COLLEGES ||--o{ STUDENTS : "has"
    COLLEGES ||--o{ EVENTS : "hosts"
    STUDENTS ||--o{ REGISTRATIONS : "registers"
    EVENTS ||--o{ REGISTRATIONS : "accepts"
    REGISTRATIONS ||--o| ATTENDANCE : "tracks"
    REGISTRATIONS ||--o| FEEDBACK : "receives"
```
