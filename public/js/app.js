(() => {
  const state = {
    phone: localStorage.getItem('clinic_phone') || null,
    date: todayStr(),
    slot: null,
    visitType: 'first_visit',
    patientName: '',
  };

  const views = {
    login: document.getElementById('view-login'),
    booking: document.getElementById('view-booking'),
    success: document.getElementById('view-success'),
    appointments: document.getElementById('view-appointments'),
    about: document.getElementById('view-about'),
  };
  const navTabs = document.getElementById('nav-tabs');

  function todayStr() {
    return new Date().toLocaleDateString('en-CA');
  }

  function maxBookingDateStr() {
    const dt = new Date();
    dt.setDate(dt.getDate() + 9); // today + next 9 days = 10-day window
    return dt.toLocaleDateString('en-CA');
  }

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => (el.hidden = key !== name));
    document.querySelectorAll('.tab-btn[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === name);
    });
  }

  function fmtDate(d) {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }

  // ---------- Login ----------
  const loginForm = document.getElementById('login-form');
  const phoneInput = document.getElementById('phone-input');
  const loginError = document.getElementById('login-error');

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = phoneInput.value.trim();
    if (!/^\d{7,15}$/.test(val)) {
      loginError.textContent = 'Enter a valid phone number (digits only).';
      return;
    }
    loginError.textContent = '';
    state.phone = val;
    localStorage.setItem('clinic_phone', val);
    enterApp();
  });

  function enterApp() {
    navTabs.hidden = false;
    showView('booking');
    initBookingView();
  }

  // ---------- Tabs ----------
  document.querySelectorAll('.tab-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      showView(view);
      if (view === 'appointments') loadAppointments();
      if (view === 'booking') refreshAvailability();
    });
  });

  // ---------- Booking ----------
  const dateInput = document.getElementById('date-input');
  const todayBtn = document.getElementById('today-btn');
  const dateLabel = document.getElementById('date-label');
  const slotGrid = document.getElementById('slot-grid');
  const bookingError = document.getElementById('booking-error');
  const confirmBtn = document.getElementById('confirm-btn');
  const nameInput = document.getElementById('patient-name-input');

  function initBookingView() {
    state.date = todayStr();
    state.slot = null;
    dateInput.min = todayStr();
    dateInput.max = maxBookingDateStr();
    dateInput.value = state.date;
    todayBtn.classList.add('active');
    bookingError.textContent = '';
    renderDateLabel();
    refreshAvailability();
  }

  function renderDateLabel() {
    dateLabel.textContent = `Booking for ${fmtDate(state.date)}`;
  }

  todayBtn.addEventListener('click', () => {
    state.date = todayStr();
    dateInput.value = state.date;
    todayBtn.classList.add('active');
    state.slot = null;
    renderDateLabel();
    refreshAvailability();
  });

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    if (dateInput.value < dateInput.min || dateInput.value > dateInput.max) {
      dateInput.value = state.date;
      return;
    }
    state.date = dateInput.value;
    todayBtn.classList.toggle('active', state.date === todayStr());
    state.slot = null;
    renderDateLabel();
    refreshAvailability();
  });

  document.querySelectorAll('input[name="visit_type"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.visitType = e.target.value;
    });
  });

  let availabilityData = null;

  async function refreshAvailability() {
    bookingError.textContent = '';
    try {
      const res = await fetch(`/api/availability?date=${encodeURIComponent(state.date)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load availability');
      availabilityData = data;
      renderSlots();
    } catch (err) {
      bookingError.textContent = err.message;
    }
  }

  function renderSlots() {
    slotGrid.querySelectorAll('.slot-card').forEach((card) => {
      const slot = card.dataset.slot;
      const info = availabilityData ? availabilityData[slot] : null;
      const availableEl = card.querySelector('[data-field="available"]');
      const capLabelEl = card.querySelector('[data-field="capacity-label"]');
      if (info) {
        availableEl.textContent = info.available;
        capLabelEl.textContent = `of ${info.capacity} tokens`;
      }
      const isFull = info && info.available <= 0;
      card.classList.toggle('full', !!isFull);
      card.classList.toggle('selected', state.slot === slot && !isFull);
    });
    updateConfirmState();
  }

  slotGrid.querySelectorAll('.slot-card').forEach((card) => {
    card.addEventListener('click', () => {
      const slot = card.dataset.slot;
      const info = availabilityData ? availabilityData[slot] : null;
      if (!info || info.available <= 0) return;
      state.slot = slot;
      renderSlots();
    });
  });

  function updateConfirmState() {
    confirmBtn.disabled = !state.slot;
  }

  confirmBtn.addEventListener('click', async () => {
    if (!state.slot) return;
    bookingError.textContent = '';
    const patientName = nameInput.value.trim();
    if (patientName.length < 2) {
      bookingError.textContent = 'Enter the patient name.';
      return;
    }
    confirmBtn.disabled = true;
    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: state.phone,
          patient_name: patientName,
          visit_type: state.visitType,
          appt_date: state.date,
          slot: state.slot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');
      showSuccess(data);
    } catch (err) {
      bookingError.textContent = err.message;
      confirmBtn.disabled = false;
      refreshAvailability();
    }
  });

  // ---------- Success ----------
  function showSuccess(data) {
    document.getElementById('success-token').textContent = `#${data.token_number}`;
    const visitLabel = data.visit_type === 'first_visit' ? 'First Visit' : 'Review';
    const slotLabel = data.slot === 'morning' ? 'Morning' : 'Evening';
    document.getElementById('success-details').textContent =
      `${data.patient_name} · ${visitLabel} · ${fmtDate(data.appt_date)} · ${slotLabel} session`;
    showView('success');
  }

  document.getElementById('success-another').addEventListener('click', () => {
    showView('booking');
    initBookingView();
  });

  document.getElementById('success-view').addEventListener('click', () => {
    showView('appointments');
    loadAppointments();
  });

  // ---------- Appointments ----------
  const apptList = document.getElementById('appointments-list');
  const apptEmpty = document.getElementById('appointments-empty');

  async function loadAppointments() {
    apptList.innerHTML = '';
    try {
      const res = await fetch(`/api/my-appointments?phone=${encodeURIComponent(state.phone)}`);
      const rows = await res.json();
      if (!res.ok) throw new Error(rows.error || 'Failed to load appointments');
      apptEmpty.hidden = rows.length > 0;
      rows.forEach((appt) => apptList.appendChild(renderAppointment(appt)));
    } catch (err) {
      apptEmpty.hidden = false;
      apptEmpty.textContent = err.message;
    }
  }

  function renderAppointment(appt) {
    const el = document.createElement('div');
    el.className = 'appt-item';
    const visitLabel = appt.visit_type === 'first_visit' ? 'First Visit' : 'Review';
    const slotLabel = appt.slot === 'morning' ? 'Morning' : 'Evening';

    const main = document.createElement('div');
    main.className = 'appt-main';

    const tokenSpan = document.createElement('span');
    tokenSpan.className = 'appt-token';
    tokenSpan.textContent = `Token #${appt.token_number}`;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'appt-meta';
    nameSpan.textContent = appt.patient_name;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'appt-meta';
    metaSpan.textContent = `${visitLabel} · ${fmtDate(appt.appt_date)} · ${slotLabel}`;

    main.appendChild(tokenSpan);
    main.appendChild(nameSpan);
    main.appendChild(metaSpan);

    const right = document.createElement('div');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.style.gap = '10px';

    const badge = document.createElement('span');
    badge.className = `badge ${appt.status}`;
    badge.textContent = appt.status === 'confirmed' ? 'Confirmed' : 'Cancelled';
    right.appendChild(badge);

    if (appt.status === 'confirmed') {
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn danger';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => cancelAppointment(appt.id));
      right.appendChild(cancelBtn);
    }

    el.appendChild(main);
    el.appendChild(right);
    return el;
  }

  async function cancelAppointment(id) {
    if (!confirm('Cancel this token?')) return;
    try {
      const res = await fetch('/api/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, phone: state.phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancel failed');
      loadAppointments();
    } catch (err) {
      alert(err.message);
    }
  }

  // ---------- Init ----------
  if (state.phone) {
    enterApp();
  } else {
    showView('login');
  }
})();
