# Clinic Token Booking

Online token booking for a clinic. Patients log in with just their phone
number, pick first visit or review, pick a date (today or from the
calendar), pick a session, and get a confirmed token number. Each day has
two sessions with fixed capacity: **Morning (30 tokens)** and
**Evening (50 tokens)**. Patients can cancel their own tokens; staff can
view and cancel any token from the admin queue.

## Run it

```bash
npm install
npm start
```

Then open:

- Patient booking: http://localhost:3000
- Staff admin queue: http://localhost:3000/admin.html

The default admin key is `clinic123`. Override it with an environment
variable before starting the server:

```bash
ADMIN_KEY=your-secret npm start
```

## Notes

- Data is stored locally in `data/clinic.db` (SQLite).
- Phone number login has no verification (no OTP/SMS) — it's treated as a
  trusted identifier, per the current scope. Add real OTP verification
  later if this goes to production with untrusted traffic.
- The admin key is a single shared secret, not per-user accounts — fine for
  one clinic front desk, not for multiple staff with different permissions.
- Token numbers increment per day/session and are never reused, even if a
  token is cancelled — this matches how physical numbered-ticket queues
  behave (new bookings always get a fresh number; the "available" count
  simply reflects open slots under the capacity).
