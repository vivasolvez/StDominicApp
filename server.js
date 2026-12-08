const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filePath) {
      // The service worker must always be re-checked so app updates reach installed phones.
      if (filePath.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache');
      if (filePath.endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json');
    },
  })
);

const SLOT_CAPACITY = { morning: 30, evening: 50 };
const ADMIN_KEY = process.env.ADMIN_KEY || 'clinic123';

const BOOKING_WINDOW_DAYS = 10;

function todayStr() {
  return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
}

function maxBookingDateStr() {
  const dt = new Date();
  dt.setDate(dt.getDate() + BOOKING_WINDOW_DAYS - 1);
  return dt.toLocaleDateString('en-CA');
}

function addDaysToDateStr(dateStr, days) {
  const dt = new Date(dateStr + 'T00:00:00');
  dt.setDate(dt.getDate() + days);
  return dt.toLocaleDateString('en-CA');
}

function isValidDate(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str) && !Number.isNaN(new Date(str + 'T00:00:00').getTime());
}

function isValidPhone(phone) {
  return typeof phone === 'string' && /^\d{7,15}$/.test(phone.trim());
}

function isValidSlot(slot) {
  return Object.hasOwn(SLOT_CAPACITY, slot);
}

function isValidName(name) {
  return typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 100;
}

function slotCounts(appt_date, slot) {
  const row = db
    .prepare(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed') AS booked,
         COALESCE(MAX(token_number), 0) AS max_token
       FROM appointments WHERE appt_date = ? AND slot = ?`
    )
    .get(appt_date, slot);
  return {
    capacity: SLOT_CAPACITY[slot],
    booked: row.booked,
    available: SLOT_CAPACITY[slot] - row.booked,
    maxToken: row.max_token,
  };
}

// slotCounts without the internal maxToken, for API responses.
function slotSummary(appt_date, slot) {
  const { capacity, booked, available } = slotCounts(appt_date, slot);
  return { capacity, booked, available };
}

// --- Patient: availability for a date (both slots) ---
app.get('/api/availability', (req, res) => {
  const date = req.query.date;
  if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });

  res.json({ date, morning: slotSummary(date, 'morning'), evening: slotSummary(date, 'evening') });
});

// --- Patient: book a token ---
const bookTxn = db.transaction((phone, patient_name, visit_type, appt_date, slot) => {
  const sameDay = db
    .prepare(`SELECT 1 FROM appointments WHERE phone = ? AND appt_date = ? AND status = 'confirmed' LIMIT 1`)
    .get(phone, appt_date);
  if (sameDay) throw new Error('SAME_DAY');

  const windowStart = addDaysToDateStr(appt_date, -1);
  const windowEnd = addDaysToDateStr(appt_date, 1);
  const withinConsecutiveDays = db
    .prepare(
      `SELECT 1 FROM appointments
       WHERE phone = ? AND status = 'confirmed'
         AND appt_date >= ? AND appt_date <= ?
       LIMIT 1`
    )
    .get(phone, windowStart, windowEnd);
  if (withinConsecutiveDays) throw new Error('CONSECUTIVE_DAY_LIMIT');

  const counts = slotCounts(appt_date, slot);
  if (counts.available <= 0) {
    throw new Error('FULL');
  }
  const token_number = counts.maxToken + 1;
  const info = db
    .prepare(
      `INSERT INTO appointments (phone, patient_name, visit_type, appt_date, slot, token_number, status)
       VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`
    )
    .run(phone, patient_name, visit_type, appt_date, slot, token_number);
  return { id: info.lastInsertRowid, token_number };
});

app.post('/api/book', (req, res) => {
  const { phone, patient_name, visit_type, appt_date, slot } = req.body || {};

  if (!isValidPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });
  if (!isValidName(patient_name)) return res.status(400).json({ error: 'Invalid patient name' });
  if (!['first_visit', 'review'].includes(visit_type))
    return res.status(400).json({ error: 'Invalid visit type' });
  if (!isValidDate(appt_date)) return res.status(400).json({ error: 'Invalid date' });
  if (appt_date < todayStr()) return res.status(400).json({ error: 'Cannot book a past date' });
  if (appt_date > maxBookingDateStr())
    return res.status(400).json({ error: `Cannot book more than ${BOOKING_WINDOW_DAYS} days ahead` });
  if (!isValidSlot(slot)) return res.status(400).json({ error: 'Invalid slot' });

  try {
    const result = bookTxn(phone.trim(), patient_name.trim(), visit_type, appt_date, slot);
    const counts = slotCounts(appt_date, slot);
    res.json({
      id: result.id,
      token_number: result.token_number,
      appt_date,
      slot,
      visit_type,
      patient_name: patient_name.trim(),
      available: counts.available,
      capacity: counts.capacity,
    });
  } catch (err) {
    if (err.message === 'SAME_DAY') {
      return res
        .status(409)
        .json({ error: 'You already have a session booked for this date. Please check My Appointments.' });
    }
    if (err.message === 'CONSECUTIVE_DAY_LIMIT') {
      return res.status(409).json({
        error: 'You already have a session booked on this day or an adjacent day. Please check My Appointments.',
      });
    }
    if (err.message === 'FULL') {
      return res.status(409).json({ error: 'This session is fully booked' });
    }
    console.error(err);
    res.status(500).json({ error: 'Booking failed' });
  }
});

// --- Patient: list my appointments ---
app.get('/api/my-appointments', (req, res) => {
  const phone = req.query.phone;
  if (!isValidPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });

  const rows = db
    .prepare(
      `SELECT id, patient_name, visit_type, appt_date, slot, token_number, status, created_at
       FROM appointments WHERE phone = ?
       ORDER BY appt_date DESC, token_number DESC`
    )
    .all(phone.trim());
  res.json(rows);
});

// --- Cancel: shared by the patient and admin cancel endpoints below ---
function cancelAppointment(appt, res) {
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  if (appt.status === 'cancelled') return res.status(400).json({ error: 'Already cancelled' });

  db.prepare(`UPDATE appointments SET status = 'cancelled', cancelled_at = datetime('now') WHERE id = ?`).run(appt.id);
  res.json({ ok: true });
}

// --- Patient: cancel own appointment ---
app.post('/api/cancel', (req, res) => {
  const { id, phone } = req.body || {};
  if (!id || !isValidPhone(phone)) return res.status(400).json({ error: 'Invalid request' });

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND phone = ?').get(id, phone.trim());
  cancelAppointment(appt, res);
});

// --- Admin auth middleware ---
function requireAdmin(req, res, next) {
  if (req.get('x-admin-key') !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { key } = req.body || {};
  if (key === ADMIN_KEY) return res.json({ ok: true });
  res.status(401).json({ error: 'Invalid admin key' });
});

app.get('/api/admin/appointments', requireAdmin, (req, res) => {
  const { date, slot } = req.query;
  if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });
  if (!isValidSlot(slot)) return res.status(400).json({ error: 'Invalid slot' });

  const rows = db
    .prepare(
      `SELECT id, phone, patient_name, visit_type, token_number, status, created_at, cancelled_at
       FROM appointments WHERE appt_date = ? AND slot = ?
       ORDER BY token_number ASC`
    )
    .all(date, slot);
  res.json({ rows, counts: slotSummary(date, slot) });
});

app.get('/api/admin/appointments/all', requireAdmin, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, phone, patient_name, visit_type, appt_date, slot, token_number, status, created_at, cancelled_at
       FROM appointments
       ORDER BY appt_date ASC, slot ASC, token_number ASC`
    )
    .all();
  res.json({ rows });
});

app.post('/api/admin/cancel', requireAdmin, (req, res) => {
  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Invalid request' });

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  cancelAppointment(appt, res);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Clinic ticketing server running at http://localhost:${PORT}`);
  console.log(`Admin key: ${ADMIN_KEY} (set ADMIN_KEY env var to override)`);
});
