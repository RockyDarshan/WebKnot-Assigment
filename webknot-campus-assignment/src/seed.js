import sqlite3 from "sqlite3";
import { open } from "sqlite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "..", "db", "database.sqlite");
const schemaPath = path.join(__dirname, "..", "db", "schema.sql");

const nowISO = () => new Date().toISOString();

async function seed() {
  // Delete existing database and recreate fresh
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log("Existing database deleted.");
  }

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  // Initialize schema
  const schema = fs.readFileSync(schemaPath, "utf8");
  await db.exec(schema);
  console.log("Database schema created.");

  // Insert college
  const result = await db.run(
    "INSERT INTO colleges (name, location) VALUES (?, ?)",
    ["Tech University", "Bangalore"]
  );
  const collegeId = result.lastID;
  console.log(`College created with ID: ${collegeId}`);

  // Students
  const students = [
    ["Alice Johnson", "alice@example.com", "CSE", 3],
    ["Bob Smith", "bob@example.com", "ECE", 2],
    ["Charlie Brown", "charlie@example.com", "IT", 4],
    ["Diya Patel", "diya@example.com", "EEE", 1],
  ];
  
  const studentIds = [];
  for (const [name, email, dept, year] of students) {
    const res = await db.run(
      "INSERT INTO students (college_id, name, email, department, year) VALUES (?, ?, ?, ?, ?)",
      [collegeId, name, email, dept, year]
    );
    studentIds.push(res.lastID);
    console.log(`Student created: ${name} (ID: ${res.lastID})`);
  }

  // Events
  const events = [
    [
      "Intro to React",
      "Workshop",
      new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      "Auditorium A",
      "upcoming",
    ],
    [
      "AI Hackathon",
      "Hackathon",
      new Date(Date.now() + 2 * 86400000).toISOString(), // Day after tomorrow
      "Innovation Lab",
      "upcoming",
    ],
    [
      "Tech Fest 2025",
      "Fest",
      new Date(Date.now() + 3 * 86400000).toISOString(), // 3 days from now
      "Main Ground",
      "upcoming",
    ],
    [
      "DSP Seminar",
      "Seminar",
      new Date(Date.now() - 7 * 86400000).toISOString(), // Last week
      "Seminar Hall",
      "completed",
    ],
    [
      "Web Development Bootcamp",
      "Workshop", 
      new Date(Date.now() - 3 * 86400000).toISOString(), // 3 days ago
      "Lab 2",
      "completed",
    ],
  ];

  const eventIds = [];
  for (const [title, type, start_at, venue, status] of events) {
    const res = await db.run(
      "INSERT INTO events (college_id, title, type, start_at, venue, status) VALUES (?, ?, ?, ?, ?, ?)",
      [collegeId, title, type, start_at, venue, status]
    );
    eventIds.push(res.lastID);
    console.log(`Event created: ${title} (ID: ${res.lastID})`);
  }

  // Registrations
  const regs = [];
  const regPairs = [
    // React Workshop
    [studentIds[0], eventIds[0]], // Alice
    [studentIds[1], eventIds[0]], // Bob
    [studentIds[2], eventIds[0]], // Charlie
    
    // AI Hackathon
    [studentIds[0], eventIds[1]], // Alice
    [studentIds[1], eventIds[1]], // Bob
    [studentIds[2], eventIds[1]], // Charlie
    [studentIds[3], eventIds[1]], // Diya
    
    // Tech Fest
    [studentIds[0], eventIds[2]], // Alice
    [studentIds[3], eventIds[2]], // Diya
    
    // DSP Seminar (completed)
    [studentIds[0], eventIds[3]], // Alice
    [studentIds[3], eventIds[3]], // Diya
    
    // Web Dev Bootcamp (completed)
    [studentIds[1], eventIds[4]], // Bob
    [studentIds[2], eventIds[4]], // Charlie
  ];
  
  for (const [sid, eid] of regPairs) {
    const res = await db.run(
      "INSERT INTO registrations (student_id, event_id, registered_at) VALUES (?, ?, ?)",
      [sid, eid, nowISO()]
    );
    regs.push({ id: res.lastID, student_id: sid, event_id: eid });
  }
  console.log(`${regs.length} registrations created.`);

  // Attendance for completed events
  // DSP Seminar attendance
  const dspRegs = regs.filter(r => r.event_id === eventIds[3]);
  for (const reg of dspRegs) {
    await db.run(
      "INSERT INTO attendance (registration_id, status, marked_at) VALUES (?, ?, ?)",
      [reg.id, "present", nowISO()]
    );
  }

  // Web Dev Bootcamp attendance  
  const webDevRegs = regs.filter(r => r.event_id === eventIds[4]);
  await db.run(
    "INSERT INTO attendance (registration_id, status, marked_at) VALUES (?, ?, ?)",
    [webDevRegs[0].id, "present", nowISO()]
  );
  await db.run(
    "INSERT INTO attendance (registration_id, status, marked_at) VALUES (?, ?, ?)",
    [webDevRegs[1].id, "absent", nowISO()]
  );

  console.log("Attendance records created.");

  // Feedback for completed events
  // DSP Seminar feedback
  await db.run(
    "INSERT INTO feedback (registration_id, rating, comment, submitted_at) VALUES (?, ?, ?, ?)",
    [dspRegs[0].id, 5, "Excellent seminar on Digital Signal Processing!", nowISO()]
  );
  await db.run(
    "INSERT INTO feedback (registration_id, rating, comment, submitted_at) VALUES (?, ?, ?, ?)",
    [dspRegs[1].id, 4, "Very informative and well-structured.", nowISO()]
  );

  // Web Dev Bootcamp feedback
  await db.run(
    "INSERT INTO feedback (registration_id, rating, comment, submitted_at) VALUES (?, ?, ?, ?)",
    [webDevRegs[0].id, 5, "Amazing hands-on experience with modern web frameworks!", nowISO()]
  );

  console.log("Feedback records created.");
  console.log("\n🎉 Seed data inserted successfully!");
  console.log("\n📊 Summary:");
  console.log(`- 1 College: Tech University`);
  console.log(`- ${studentIds.length} Students`);
  console.log(`- ${eventIds.length} Events`);
  console.log(`- ${regs.length} Registrations`);
  console.log(`- Attendance and feedback for completed events`);
  
  await db.close();
}

seed().catch(console.error);