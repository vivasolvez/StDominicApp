(() => {
  const { todayStr, apiFetch, ICONS } = Shared;
  const fmtDate = (d) => Shared.fmtDate(d);
  const fmtLongDate = (d) => Shared.fmtDate(d, { long: true });

  const visitLabel = (visitType) => (visitType === 'first_visit' ? 'First Visit' : 'Review');
  const slotLabel = (slot) => (slot === 'morning' ? 'Morning' : 'Evening');
  const statusBadgeHtml = (status) =>
    `<span class="badge ${status}">${status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span>`;

  const state = {
    key: sessionStorage.getItem('clinic_admin_key') || null,
    date: todayStr(),
    slot: 'morning',
  };

  const viewLogin = document.getElementById('view-admin-login');
  const viewDash = document.getElementById('view-admin-dash');
  const navTabs = document.getElementById('nav-tabs');

  function showLoggedIn() {
    navTabs.hidden = false;
    viewLogin.hidden = true;
    viewDash.hidden = false;
    document.getElementById('admin-hero-date').textContent = fmtLongDate(todayStr());
    initDash();
    loadAllBookings();
  }

  function showLoggedOut() {
    navTabs.hidden = true;
    viewLogin.hidden = false;
    viewDash.hidden = true;
  }

  // Centralizes 401 handling for every admin API call: expired/invalid
  // session key always bounces back to the login screen.
  async function adminFetch(url, options = {}) {
    try {
      return await apiFetch(url, { ...options, headers: { ...options.headers, 'x-admin-key': state.key } });
    } catch (err) {
      if (err.status === 401) showLoggedOut();
      throw err;
    }
  }

  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = document.getElementById('admin-key-input').value;
    const errEl = document.getElementById('admin-login-error');
    errEl.textContent = '';
    try {
      await apiFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      state.key = key;
      sessionStorage.setItem('clinic_admin_key', key);
      showLoggedIn();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById('admin-logout-btn').addEventListener('click', () => {
    state.key = null;
    sessionStorage.removeItem('clinic_admin_key');
    showLoggedOut();
  });

  // ---------- Token Queue (one date + slot) ----------
  const dateInput = document.getElementById('admin-date-input');
  const todayBtn = document.getElementById('admin-today-btn');
  const summaryEl = document.getElementById('admin-summary');
  const tbody = document.getElementById('admin-table-body');
  const emptyEl = document.getElementById('admin-empty');

  function initDash() {
    state.date = todayStr();
    dateInput.min = ''; // admin can view past dates too
    dateInput.value = state.date;
    todayBtn.classList.add('active');
    loadQueue();
  }

  todayBtn.addEventListener('click', () => {
    state.date = todayStr();
    dateInput.value = state.date;
    todayBtn.classList.add('active');
    loadQueue();
  });

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    state.date = dateInput.value;
    todayBtn.classList.toggle('active', state.date === todayStr());
    loadQueue();
  });

  document.querySelectorAll('input[name="admin_slot"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.slot = e.target.value;
      loadQueue();
    });
  });

  async function loadQueue() {
    try {
      const data = await adminFetch(
        `/api/admin/appointments?date=${encodeURIComponent(state.date)}&slot=${encodeURIComponent(state.slot)}`
      );
      renderSummary(data.counts);
      renderTable(data.rows);
    } catch (err) {
      tbody.innerHTML = '';
      emptyEl.hidden = false;
      emptyEl.textContent = err.message;
    }
  }

  function statSummaryHtml(stats) {
    return stats
      .map(
        ({ icon, num, label }) =>
          `<div class="summary-stat"><span class="summary-stat-icon">${icon}</span><div><div class="num">${num}</div><div class="label">${label}</div></div></div>`
      )
      .join('');
  }

  function renderSummary(counts) {
    summaryEl.innerHTML = statSummaryHtml([
      { icon: ICONS.ticket, num: counts.capacity, label: 'Capacity' },
      { icon: ICONS.user, num: counts.booked, label: 'Booked' },
      { icon: ICONS.check, num: counts.available, label: 'Available' },
    ]);
  }

  function renderTable(rows) {
    tbody.innerHTML = '';
    emptyEl.hidden = rows.length > 0;
    rows.forEach((appt) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${appt.token_number}</td>
        <td class="col-name"></td>
        <td>${appt.phone}</td>
        <td>${visitLabel(appt.visit_type)}</td>
        <td>${statusBadgeHtml(appt.status)}</td>
        <td></td>
      `;
      tr.querySelector('.col-name').textContent = appt.patient_name;
      if (appt.status === 'confirmed') {
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn danger';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => cancelAppointment(appt.id, loadQueue));
        tr.lastElementChild.appendChild(cancelBtn);
      }
      tbody.appendChild(tr);
    });
  }

  async function cancelAppointment(id, onCancelled) {
    if (!confirm('Cancel this token?')) return;
    try {
      await adminFetch('/api/admin/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      onCancelled();
    } catch (err) {
      alert(err.message);
    }
  }

  // ---------- View switch (Queue / All Bookings) ----------
  const panelQueue = document.getElementById('admin-panel-queue');
  const panelAll = document.getElementById('admin-panel-all');
  const viewSwitchBtns = document.querySelectorAll('[data-admin-view]');

  viewSwitchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.adminView;
      viewSwitchBtns.forEach((b) => b.classList.toggle('active', b === btn));
      panelQueue.hidden = view !== 'queue';
      panelAll.hidden = view !== 'all';
      if (view === 'all') loadAllBookings();
    });
  });

  // ---------- All bookings (every date) ----------
  const allSummaryEl = document.getElementById('admin-all-summary');
  const allTbody = document.getElementById('admin-all-table-body');
  const allEmptyEl = document.getElementById('admin-all-empty');

  async function loadAllBookings() {
    try {
      const data = await adminFetch('/api/admin/appointments/all');
      renderAllSummary(data.rows);
      renderAllTable(data.rows);
    } catch (err) {
      allTbody.innerHTML = '';
      allEmptyEl.hidden = false;
      allEmptyEl.textContent = err.message;
    }
  }

  function renderAllSummary(rows) {
    const confirmed = rows.filter((r) => r.status === 'confirmed').length;
    allSummaryEl.innerHTML = statSummaryHtml([
      { icon: ICONS.calendar, num: rows.length, label: 'Total' },
      { icon: ICONS.check, num: confirmed, label: 'Confirmed' },
      { icon: ICONS.xCircle, num: rows.length - confirmed, label: 'Cancelled' },
    ]);
  }

  function renderAllTable(rows) {
    allTbody.innerHTML = '';
    allEmptyEl.hidden = rows.length > 0;
    let lastDate = null;
    rows.forEach((appt) => {
      if (appt.appt_date !== lastDate) {
        lastDate = appt.appt_date;
        const groupRow = document.createElement('tr');
        groupRow.className = 'date-group-row';
        const groupCell = document.createElement('td');
        groupCell.colSpan = 6;
        groupCell.textContent = fmtDate(appt.appt_date);
        groupRow.appendChild(groupCell);
        allTbody.appendChild(groupRow);
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${slotLabel(appt.slot)}</td>
        <td>#${appt.token_number}</td>
        <td class="col-name"></td>
        <td>${appt.phone}</td>
        <td>${visitLabel(appt.visit_type)}</td>
        <td>${statusBadgeHtml(appt.status)}</td>
      `;
      tr.querySelector('.col-name').textContent = appt.patient_name;
      allTbody.appendChild(tr);
    });
  }

  // ---------- Init ----------
  if (state.key) {
    showLoggedIn();
  } else {
    showLoggedOut();
  }
})();
