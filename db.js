const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'clinic.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    patient_name TEXT NOT NULL DEFAULT '',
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

const hasPatientName = db.prepare("SELECT 1 FROM pragma_table_info('appointments') WHERE name = 'patient_name'").get();
if (!hasPatientName) {
  db.exec(`ALTER TABLE appointments ADD COLUMN patient_name TEXT NOT NULL DEFAULT ''`);
}

module.exports = db;
