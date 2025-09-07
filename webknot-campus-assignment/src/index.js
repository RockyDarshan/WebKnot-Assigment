import express from "express";
import cors from "cors";
import morgan from "morgan";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const dbPath = path.join(__dirname, "..", "db", "database.sqlite");
const schemaPath = path.join(__dirname, "..", "db", "schema.sql");

// Helpers
const nowISO = () => new Date().toISOString();

let db;

// --- Initialize DB ---
async function initDB() {
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });
  const schema = fs.readFileSync(schemaPath, "utf8");
  await db.exec(schema);
}

// --- Utility ---
async function getRegistration(studentId, eventId) {
  return db.get(
    "SELECT * FROM registrations WHERE student_id = ? AND event_id = ?",
    [studentId, eventId]
  );
}

// --- Routes ---
// Health
app.get("/", (req, res) => {
  res.json({ ok: true, service: "Campus Event Reporting API" });
});

// Colleges
app.post("/colleges", async (req, res) => {
  const { name, location } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const result = await db.run(
    "INSERT INTO colleges (name, location) VALUES (?, ?)",
    [name, location || null]
  );
  res.status(201).json({ id: result.lastID, name, location });
});

app.get("/colleges", async (req, res) => {
  const rows = await db.all("SELECT * FROM colleges");
  res.json(rows);
});

// Students
app.post("/students", async (req, res) => {
  const { college_id, name, email, department, year } = req.body;
  if (!college_id || !name || !email)
    return res
      .status(400)
      .json({ error: "college_id, name, email are required" });

  try {
    const result = await db.run(
      "INSERT INTO students (college_id, name, email, department, year) VALUES (?, ?, ?, ?, ?)",
      [college_id, name, email, department || null, year || null]
    );
    res
      .status(201)
      .json({ id: result.lastID, college_id, name, email, department, year });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/students/:id/registrations", async (req, res) => {
  const { id } = req.params;
  const rows = await db.all(
    `
    SELECT r.id as registration_id, e.id as event_id, e.title, e.type, e.start_at, e.venue, e.status, r.registered_at
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    WHERE r.student_id = ?
    ORDER BY e.start_at DESC
  `,
    [id]
  );
  res.json(rows);
});

// Events
app.post("/events", async (req, res) => {
  const { college_id, title, type, start_at, venue, status } = req.body;
  if (!college_id || !title || !type || !start_at)
    return res
      .status(400)
      .json({ error: "college_id, title, type, start_at are required" });
  const st = status || "upcoming";
  const result = await db.run(
    "INSERT INTO events (college_id, title, type, start_at, venue, status) VALUES (?, ?, ?, ?, ?, ?)",
    [college_id, title, type, start_at, venue || null, st]
  );
  res
    .status(201)
    .json({
      id: result.lastID,
      college_id,
      title,
      type,
      start_at,
      venue,
      status: st,
    });
});

app.get("/events", async (req, res) => {
  const { type, status, college_id } = req.query;
  let where = [];
  let params = [];
  if (type) {
    where.push("type = ?");
    params.push(type);
  }
  if (status) {
    where.push("status = ?");
    params.push(status);
  }
  if (college_id) {
    where.push("college_id = ?");
    params.push(college_id);
  }
  const sql =
    "SELECT * FROM events" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY start_at DESC";
  const rows = await db.all(sql, params);
  res.json(rows);
});

app.get("/events/:id", async (req, res) => {
  const { id } = req.params;
  const row = await db.get("SELECT * FROM events WHERE id = ?", [id]);
  if (!row) return res.status(404).json({ error: "event not found" });
  res.json(row);
});

// Registrations
app.post("/events/:id/register", async (req, res) => {
  const { id } = req.params;
  const { student_id } = req.body;
  if (!student_id)
    return res.status(400).json({ error: "student_id is required" });

  const event = await db.get("SELECT * FROM events WHERE id = ?", [id]);
  if (!event) return res.status(404).json({ error: "event not found" });

  try {
    const result = await db.run(
      "INSERT INTO registrations (student_id, event_id, registered_at) VALUES (?, ?, ?)",
      [student_id, id, nowISO()]
    );
    res
      .status(201)
      .json({ id: result.lastID, student_id, event_id: Number(id) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Attendance
app.post("/events/:id/attendance", async (req, res) => {
  const { id } = req.params;
  const { student_id, status } = req.body;
  if (!student_id || !status)
    return res
      .status(400)
      .json({ error: "student_id and status are required" });
  if (!["present", "absent"].includes(status))
    return res.status(400).json({ error: "status must be present|absent" });

  const reg = await getRegistration(student_id, id);
  if (!reg)
    return res
      .status(400)
      .json({ error: "student is not registered for this event" });

  try {
    const result = await db.run(
      "INSERT INTO attendance (registration_id, status, marked_at) VALUES (?, ?, ?)",
      [reg.id, status, nowISO()]
    );
    res
      .status(201)
      .json({ id: result.lastID, registration_id: reg.id, status });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/events/:id/attendance", async (req, res) => {
  const { id } = req.params;
  const rows = await db.all(
    `
    SELECT a.id, a.status, a.marked_at, s.id AS student_id, s.name, s.email
    FROM attendance a
    JOIN registrations r ON r.id = a.registration_id
    JOIN students s ON s.id = r.student_id
    WHERE r.event_id = ?
  `,
    [id]
  );
  res.json(rows);
});

// Feedback
app.post("/events/:id/feedback", async (req, res) => {
  const { id } = req.params;
  const { student_id, rating, comment } = req.body;
  if (!student_id || rating == null)
    return res.status(400).json({ error: "student_id and rating are required" });
  if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5))
    return res.status(400).json({ error: "rating must be int 1..5" });

  const reg = await getRegistration(student_id, id);
  if (!reg)
    return res
      .status(400)
      .json({ error: "student is not registered for this event" });

  try {
    const result = await db.run(
      "INSERT INTO feedback (registration_id, rating, comment, submitted_at) VALUES (?, ?, ?, ?)",
      [reg.id, rating, comment || null, nowISO()]
    );
    res
      .status(201)
      .json({ id: result.lastID, registration_id: reg.id, rating, comment });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/events/:id/feedback", async (req, res) => {
  const { id } = req.params;
  const rows = await db.all(
    `
    SELECT f.id, f.rating, f.comment, f.submitted_at, s.id AS student_id, s.name
    FROM feedback f
    JOIN registrations r ON r.id = f.registration_id
    JOIN students s ON s.id = r.student_id
    WHERE r.event_id = ?
  `,
    [id]
  );
  res.json(rows);
});

// Reports
app.get("/reports/event-popularity", async (req, res) => {
  const rows = await db.all(`
    SELECT e.id AS event_id, e.title, e.type, e.start_at, e.status,
           COUNT(r.id) AS registrations
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    WHERE e.status != 'cancelled'
    GROUP BY e.id
    ORDER BY registrations DESC, e.start_at DESC
  `);
  res.json(rows);
});

app.get("/reports/student-participation/:student_id", async (req, res) => {
  const { student_id } = req.params;
  const summary = await db.get(
    `
    SELECT s.id AS student_id, s.name, s.email,
           SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS events_attended
    FROM students s
    LEFT JOIN registrations r ON r.student_id = s.id
    LEFT JOIN attendance a ON a.registration_id = r.id
    WHERE s.id = ?
  `,
    [student_id]
  );
  const details = await db.all(
    `
    SELECT e.id AS event_id, e.title, e.type, e.start_at, a.status
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    LEFT JOIN attendance a ON a.registration_id = r.id
    WHERE r.student_id = ?
    ORDER BY e.start_at DESC
  `,
    [student_id]
  );
  res.json({ summary, details });
});

app.get("/reports/top-students", async (req, res) => {
  const rows = await db.all(`
    SELECT s.id AS student_id, s.name, s.email,
           COALESCE(SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END), 0) AS attended
    FROM students s
    LEFT JOIN registrations r ON r.student_id = s.id
    LEFT JOIN attendance a ON a.registration_id = r.id
    GROUP BY s.id
    ORDER BY attended DESC, s.id ASC
    LIMIT 3
  `);
  res.json(rows);
});

app.get("/reports/events", async (req, res) => {
  const { type } = req.query;
  const rows = await db.all(
    `
    SELECT e.* FROM events e
    WHERE (? IS NULL OR e.type = ?)
    ORDER BY e.start_at DESC
  `,
    [type || null, type || null]
  );
  res.json(rows);
});


// Event Stats: registrations, attendance %, average feedback (with optional filters)
app.get("/reports/event-stats", async (req, res) => {
  const { type, college_id } = req.query;

  const rows = await db.all(
    `
    SELECT 
      e.id            AS event_id,
      e.title,
      e.type,
      e.start_at,
      e.status,
      e.college_id,
      COUNT(DISTINCT r.id)                                                   AS registrations,
      COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0)     AS attended,
      CASE 
        WHEN COUNT(DISTINCT r.id) = 0 THEN 0
        ELSE ROUND(100.0 * 
             COALESCE(SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END),0) 
             / COUNT(DISTINCT r.id), 2)
      END                                                                    AS attendance_percent,
      ROUND(AVG(f.rating), 2)                                                AS avg_feedback
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    LEFT JOIN attendance a     ON a.registration_id = r.id
    LEFT JOIN feedback f       ON f.registration_id = r.id
    WHERE e.status != 'cancelled'
      AND (? IS NULL OR e.type = ?)
      AND (? IS NULL OR e.college_id = ?)
    GROUP BY e.id
    ORDER BY registrations DESC, e.start_at DESC
    `,
    [type || null, type || null, college_id || null, college_id || null]
  );

  res.json(rows);
});



// --- Start ---
const PORT = process.env.PORT || 3000;
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Campus Event Reporting API listening on http://localhost:${PORT}`);
  });
});
