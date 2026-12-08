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

## Install on a phone (PWA)

The patient site is an installable web app (manifest + service worker), so
patients can add it to their home screen from the link — no app store.

- **Android (Chrome):** an **Install** button appears in the top bar; tap it.
- **iPhone (Safari):** a hint appears — tap **Share → Add to Home Screen**.

Installing needs HTTPS (Render provides it; `localhost` also works for
testing). The service worker is network-first and never caches `/api/`
calls, so bookings are always live; the app shell still opens offline.
App and favicon icons live in `public/icons/`, cropped from the SDC mark in
`public/images/logo.png`.

Patients can also **download their token** as an image from the
confirmation screen or from My Appointments.

## Notes

- Data is stored locally in `data/clinic.db` (SQLite).
- Each phone number can have only one confirmed session per date and cannot
  book on two consecutive days (today and the very next day). Cancelled
  bookings do not count.
- Phone number login has no verification (no OTP/SMS) — it's treated as a
  trusted identifier, per the current scope. Add real OTP verification
  later if this goes to production with untrusted traffic.
- The admin key is a single shared secret, not per-user accounts — fine for
  one clinic front desk, not for multiple staff with different permissions.
- Token numbers increment per day/session and are never reused, even if a
  token is cancelled — this matches how physical numbered-ticket queues
  behave (new bookings always get a fresh number; the "available" count
  simply reflects open slots under the capacity).
