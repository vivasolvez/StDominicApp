const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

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

function isValidDate(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str) && !Number.isNaN(new Date(str + 'T00:00:00').getTime());
}

function isValidPhone(phone) {
  return typeof phone === 'string' && /^\d{7,15}$/.test(phone.trim());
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

// --- Patient: availability for a date (both slots) ---
app.get('/api/availability', (req, res) => {
  const date = req.query.date;
  if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });

  const morning = slotCounts(date, 'morning');
  const evening = slotCounts(date, 'evening');
  res.json({
    date,
    morning: { capacity: morning.capacity, booked: morning.booked, available: morning.available },
    evening: { capacity: evening.capacity, booked: evening.booked, available: evening.available },
  });
});

// --- Patient: book a token ---
const bookTxn = db.transaction((phone, patient_name, visit_type, appt_date, slot) => {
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
  if (!['morning', 'evening'].includes(slot)) return res.status(400).json({ error: 'Invalid slot' });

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

// --- Patient: cancel own appointment ---
app.post('/api/cancel', (req, res) => {
  const { id, phone } = req.body || {};
  if (!id || !isValidPhone(phone)) return res.status(400).json({ error: 'Invalid request' });

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND phone = ?').get(id, phone.trim());
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  if (appt.status === 'cancelled') return res.status(400).json({ error: 'Already cancelled' });

  db.prepare(`UPDATE appointments SET status = 'cancelled', cancelled_at = datetime('now') WHERE id = ?`).run(id);
  res.json({ ok: true });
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
  if (!['morning', 'evening'].includes(slot)) return res.status(400).json({ error: 'Invalid slot' });

  const rows = db
    .prepare(
      `SELECT id, phone, patient_name, visit_type, token_number, status, created_at, cancelled_at
       FROM appointments WHERE appt_date = ? AND slot = ?
       ORDER BY token_number ASC`
    )
    .all(date, slot);
  const counts = slotCounts(date, slot);
  res.json({ rows, counts: { capacity: counts.capacity, booked: counts.booked, available: counts.available } });
});

app.post('/api/admin/cancel', requireAdmin, (req, res) => {
  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Invalid request' });

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  if (appt.status === 'cancelled') return res.status(400).json({ error: 'Already cancelled' });

  db.prepare(`UPDATE appointments SET status = 'cancelled', cancelled_at = datetime('now') WHERE id = ?`).run(id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Clinic ticketing server running at http://localhost:${PORT}`);
  console.log(`Admin key: ${ADMIN_KEY} (set ADMIN_KEY env var to override)`);
});
