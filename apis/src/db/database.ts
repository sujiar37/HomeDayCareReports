import Database from "better-sqlite3";
import path from "path";

// SQLite DB file in project root (can mount as volume)
const dbPath = path.resolve("daycare.db");
export const db = new Database(dbPath);

// Initialize reports table
db.prepare(`
CREATE TABLE IF NOT EXISTS daily_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
  diaper TEXT,
  morning_snack BOOLEAN,
  lunch BOOLEAN,
  evening_snack BOOLEAN,
  nap_start TEXT,
  nap_end TEXT,
  activities TEXT,
  notes TEXT
)
`).run();

export default db;