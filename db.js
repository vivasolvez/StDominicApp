const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'data', 'clinic.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    visit_type TEXT NOT NULL CHECK (visit_type IN ('first_visit', 'review')),
    appt_date TEXT NOT NULL,
    slot TEXT NOT NULL CHECK (slot IN ('morning', 'evening')),
    token_number INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    cancelled_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_appt_date_slot ON appointments (appt_date, slot);
  CREATE INDEX IF NOT EXISTS idx_appt_phone ON appointments (phone);
`);

module.exports = db;
