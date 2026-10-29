(() => {
  const state = {
    key: sessionStorage.getItem('clinic_admin_key') || null,
    date: todayStr(),
    slot: 'morning',
  };

  function todayStr() {
    return new Date().toLocaleDateString('en-CA');
  }

  function fmtDate(d) {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }

  const viewLogin = document.getElementById('view-admin-login');
  const viewDash = document.getElementById('view-admin-dash');
  const navTabs = document.getElementById('nav-tabs');

  function showLoggedIn() {
    navTabs.hidden = false;
    viewLogin.hidden = true;
    viewDash.hidden = false;
    initDash();
  }

  function showLoggedOut() {
    navTabs.hidden = true;
    viewLogin.hidden = false;
    viewDash.hidden = true;
  }

  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = document.getElementById('admin-key-input').value;
    const errEl = document.getElementById('admin-login-error');
    errEl.textContent = '';
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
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

  const dateInput = document.getElementById('admin-date-input');
  const todayBtn = document.getElementById('admin-today-btn');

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

  const summaryEl = document.getElementById('admin-summary');
  const tbody = document.getElementById('admin-table-body');
  const emptyEl = document.getElementById('admin-empty');

  async function loadQueue() {
    try {
      const res = await fetch(
        `/api/admin/appointments?date=${encodeURIComponent(state.date)}&slot=${encodeURIComponent(state.slot)}`,
        { headers: { 'x-admin-key': state.key } }
      );
      if (res.status === 401) {
        showLoggedOut();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load queue');
      renderSummary(data.counts);
      renderTable(data.rows);
    } catch (err) {
      tbody.innerHTML = '';
      emptyEl.hidden = false;
      emptyEl.textContent = err.message;
    }
  }

  function renderSummary(counts) {
    summaryEl.innerHTML = `
      <div class="summary-stat"><div class="num">${counts.capacity}</div><div class="label">Capacity</div></div>
      <div class="summary-stat"><div class="num">${counts.booked}</div><div class="label">Booked</div></div>
      <div class="summary-stat"><div class="num">${counts.available}</div><div class="label">Available</div></div>
    `;
  }

  function renderTable(rows) {
    tbody.innerHTML = '';
    emptyEl.hidden = rows.length > 0;
    rows.forEach((appt) => {
      const tr = document.createElement('tr');
      const visitLabel = appt.visit_type === 'first_visit' ? 'First Visit' : 'Review';
      tr.innerHTML = `
        <td>#${appt.token_number}</td>
        <td></td>
        <td>${appt.phone}</td>
        <td>${visitLabel}</td>
        <td><span class="badge ${appt.status}">${appt.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span></td>
        <td></td>
      `;
      tr.children[1].textContent = appt.patient_name;
      if (appt.status === 'confirmed') {
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn danger';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => cancelAppointment(appt.id));
        tr.lastElementChild.appendChild(cancelBtn);
      }
      tbody.appendChild(tr);
    });
  }

  async function cancelAppointment(id) {
    if (!confirm('Cancel this token?')) return;
    try {
      const res = await fetch('/api/admin/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': state.key },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancel failed');
      loadQueue();
    } catch (err) {
      alert(err.message);
    }
  }

  // ---------- Init ----------
  if (state.key) {
    showLoggedIn();
  } else {
    showLoggedOut();
  }
})();
