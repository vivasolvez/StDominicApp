(() => {
  const { todayStr, apiFetch, ICONS } = Shared;

  const TRANSLATIONS = {
    en: {
      loginTitle: 'Welcome',
      loginSubtitle: 'Enter your phone number to book or manage your token.',
      phoneLabel: 'Phone number',
      phonePlaceholder: 'e.g. 9876543210',
      continueBtn: 'Continue',
      invalidPhone: 'Enter a valid phone number (digits only).',
      navBooking: 'Book',
      navAppointments: 'Appointments',
      navAbout: 'About',
      bannerUpcomingOne: 'You have {n} upcoming appointment',
      bannerUpcomingOther: 'You have {n} upcoming appointments',
      bookingTitle: 'Book a Token',
      patientNameLabel: 'Patient name',
      patientNamePlaceholder: 'Full name',
      enterPatientName: 'Enter the patient name.',
      visitTypeLabel: 'Visit type',
      firstVisit: 'First Visit',
      review: 'Review',
      dateLabel: 'Date',
      todayBtn: 'Today',
      bookingForDate: 'Booking for {date}',
      sessionLabel: 'Session',
      morning: 'Morning',
      evening: 'Evening',
      ofTokens: 'of {n} tokens',
      confirmBooking: 'Confirm Booking',
      tokenConfirmed: 'Token Confirmed',
      bookAnother: 'Book Another',
      viewAppointments: 'View My Appointments',
      myAppointmentsTitle: 'My Appointments',
      noAppointments: 'No appointments yet.',
      cancelBtn: 'Cancel',
      confirmed: 'Confirmed',
      cancelled: 'Cancelled',
      cancelConfirm: 'Cancel this token?',
      aboutTitle: 'About',
      doctorSpecialty: 'Orthopedic Surgeon',
      tokenLabel: 'Token #{n}',
      tokenWord: 'Token',
      showAtReception: 'Show this token at the reception',
      downloadToken: 'Download Token',
      downloadBtn: 'Download',
      installApp: 'Install',
      iosInstallHint: 'Install this app: tap Share, then “Add to Home Screen”.',
    },
    ml: {
      loginTitle: 'സ്വാഗതം',
      loginSubtitle: 'ടോക്കൺ ബുക്ക് ചെയ്യാനോ പരിപാലിക്കാനോ നിങ്ങളുടെ ഫോൺ നമ്പർ നൽകുക.',
      phoneLabel: 'ഫോൺ നമ്പർ',
      phonePlaceholder: 'ഉദാ. 9876543210',
      continueBtn: 'തുടരുക',
      invalidPhone: 'സാധുവായ ഫോൺ നമ്പർ നൽകുക (അക്കങ്ങൾ മാത്രം).',
      navBooking: 'ബുക്ക്',
      navAppointments: 'അപ്പോയിന്റ്മെന്റുകൾ',
      navAbout: 'വിവരങ്ങൾ',
      bannerUpcomingOne: 'നിങ്ങൾക്ക് {n} വരാനിരിക്കുന്ന അപ്പോയിന്റ്മെന്റ് ഉണ്ട്',
      bannerUpcomingOther: 'നിങ്ങൾക്ക് {n} വരാനിരിക്കുന്ന അപ്പോയിന്റ്മെന്റുകൾ ഉണ്ട്',
      bookingTitle: 'ടോക്കൺ ബുക്ക് ചെയ്യുക',
      patientNameLabel: 'രോഗിയുടെ പേര്',
      patientNamePlaceholder: 'പൂർണ്ണ നാമം',
      enterPatientName: 'രോഗിയുടെ പേര് നൽകുക.',
      visitTypeLabel: 'സന്ദർശന തരം',
      firstVisit: 'ആദ്യ സന്ദർശനം',
      review: 'റിവ്യൂ',
      dateLabel: 'തീയതി',
      todayBtn: 'ഇന്ന്',
      bookingForDate: '{date} തീയതിക്കുള്ള ബുക്കിംഗ്',
      sessionLabel: 'സെഷൻ',
      morning: 'രാവിലെ',
      evening: 'വൈകുന്നേരം',
      ofTokens: '{n} ടോക്കണുകളിൽ',
      confirmBooking: 'ബുക്കിംഗ് സ്ഥിരീകരിക്കുക',
      tokenConfirmed: 'ടോക്കൺ സ്ഥിരീകരിച്ചു',
      bookAnother: 'മറ്റൊന്ന് ബുക്ക് ചെയ്യുക',
      viewAppointments: 'എന്റെ അപ്പോയിന്റ്മെന്റുകൾ കാണുക',
      myAppointmentsTitle: 'എന്റെ അപ്പോയിന്റ്മെന്റുകൾ',
      noAppointments: 'ഇതുവരെ അപ്പോയിന്റ്മെന്റുകൾ ഇല്ല.',
      cancelBtn: 'റദ്ദാക്കുക',
      confirmed: 'സ്ഥിരീകരിച്ചു',
      cancelled: 'റദ്ദാക്കി',
      cancelConfirm: 'ഈ ടോക്കൺ റദ്ദാക്കണോ?',
      aboutTitle: 'വിവരങ്ങൾ',
      doctorSpecialty: 'ഓർത്തോപെഡിക് സർജൻ',
      tokenLabel: 'ടോക്കൺ #{n}',
      tokenWord: 'ടോക്കൺ',
      showAtReception: 'റിസപ്ഷനിൽ ഈ ടോക്കൺ കാണിക്കുക',
      downloadToken: 'ടോക്കൺ ഡൗൺലോഡ് ചെയ്യുക',
      downloadBtn: 'ഡൗൺലോഡ്',
      installApp: 'ഇൻസ്റ്റാൾ',
      iosInstallHint: 'ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യാൻ: Share ടാപ്പ് ചെയ്ത് “Add to Home Screen” തിരഞ്ഞെടുക്കുക.',
    },
  };

  const ERROR_MAP_ML = {
    'You already have a session booked for this date. Please check My Appointments.':
      'നിങ്ങൾ ഈ തീയതിക്ക് ഇതിനകം ഒരു സെഷൻ ബുക്ക് ചെയ്തിട്ടുണ്ട്. ദയവായി "എന്റെ അപ്പോയിന്റ്മെന്റുകൾ" പരിശോധിക്കുക.',
    'You already have a session booked on this day or an adjacent day. Please check My Appointments.':
      'ഈ ദിവസത്തിനോ തൊട്ടടുത്ത ദിവസത്തിനോ നിങ്ങൾ ഇതിനകം ഒരു സെഷൻ ബുക്ക് ചെയ്തിട്ടുണ്ട്. ദയവായി "എന്റെ അപ്പോയിന്റ്മെന്റുകൾ" പരിശോധിക്കുക.',
    'This session is fully booked': 'ഈ സെഷൻ പൂർണ്ണമായും ബുക്ക് ചെയ്തു കഴിഞ്ഞു',
    'Cannot book a past date': 'മുൻകാല തീയതി ബുക്ക് ചെയ്യാൻ കഴിയില്ല',
    'Appointment not found': 'അപ്പോയിന്റ്മെന്റ് കണ്ടെത്തിയില്ല',
    'Already cancelled': 'ഇതിനകം റദ്ദാക്കി',
    'Booking failed': 'ബുക്കിംഗ് പരാജയപ്പെട്ടു',
    'Request failed': 'അഭ്യർത്ഥന പരാജയപ്പെട്ടു. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
  };

  const state = {
    phone: localStorage.getItem('clinic_phone') || null,
    lang: localStorage.getItem('clinic_lang') || 'en',
    date: todayStr(),
    slot: null,
    visitType: 'first_visit',
    appointments: [],
    lastBooking: null,
  };

  const views = {
    login: document.getElementById('view-login'),
    booking: document.getElementById('view-booking'),
    success: document.getElementById('view-success'),
    appointments: document.getElementById('view-appointments'),
    about: document.getElementById('view-about'),
  };
  const bottomNav = document.getElementById('bottom-nav');

  function t(key, vars) {
    let str = (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang][key]) || TRANSLATIONS.en[key] || key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replace(`{${k}}`, v);
      });
    }
    return str;
  }

  // visit_type/slot are already valid translation keys ('first_visit' is
  // mapped to 'firstVisit', 'morning'/'evening' match their key directly).
  const visitLabel = (visitType) => t(visitType === 'first_visit' ? 'firstVisit' : 'review');
  const slotLabel = (slot) => t(slot);

  function translateError(message) {
    if (!message || state.lang !== 'ml') return message;
    return ERROR_MAP_ML[message] || message;
  }

  function maxBookingDateStr() {
    const dt = new Date();
    dt.setDate(dt.getDate() + 9); // today + next 9 days = 10-day window
    return dt.toLocaleDateString('en-CA');
  }

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => (el.hidden = key !== name));
    document.querySelectorAll('.bottom-nav-btn[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === name);
    });
  }

  function goToView(name) {
    showView(name);
    if (name === 'appointments') loadAppointments();
    if (name === 'booking') {
      bookingError.textContent = '';
      refreshAvailability();
    }
  }

  function fmtDate(d) {
    return Shared.fmtDate(d, { locale: state.lang === 'ml' ? 'ml-IN' : undefined });
  }

  // ---------- Language ----------
  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPh);
    });
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });

    // Re-render dynamic content that depends on language
    if (!views.booking.hidden) {
      renderDateLabel();
      renderSlots();
    }
    if (!views.appointments.hidden) renderAppointments();
    if (!views.success.hidden) renderTicket();
    updateBanner();
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.lang === state.lang) return;
      state.lang = btn.dataset.lang;
      localStorage.setItem('clinic_lang', state.lang);
      applyTranslations();
    });
  });

  // ---------- Login ----------
  const loginForm = document.getElementById('login-form');
  const phoneInput = document.getElementById('phone-input');
  const loginError = document.getElementById('login-error');

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = phoneInput.value.trim();
    if (!/^\d{7,15}$/.test(val)) {
      loginError.textContent = t('invalidPhone');
      return;
    }
    loginError.textContent = '';
    state.phone = val;
    localStorage.setItem('clinic_phone', val);
    enterApp();
  });

  function enterApp() {
    bottomNav.hidden = false;
    document.getElementById('hero-phone').textContent = formatPhone(state.phone);
    showView('booking');
    initBookingView();
    fetchAppointments().then(updateBanner);
  }

  function formatPhone(phone) {
    return phone ? phone.replace(/(\d{5})(\d+)/, '$1 $2') : '';
  }

  // ---------- Bottom nav ----------
  document.querySelectorAll('.bottom-nav-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => goToView(btn.dataset.view));
  });

  // ---------- Upcoming banner ----------
  const upcomingBanner = document.getElementById('upcoming-banner');
  const upcomingBannerText = document.getElementById('upcoming-banner-text');

  upcomingBanner.addEventListener('click', (e) => {
    e.preventDefault();
    goToView('appointments');
  });

  function updateBanner() {
    const today = todayStr();
    const count = state.appointments.filter((a) => a.status === 'confirmed' && a.appt_date >= today).length;
    upcomingBanner.hidden = count === 0;
    if (count > 0) {
      upcomingBannerText.textContent = t(count === 1 ? 'bannerUpcomingOne' : 'bannerUpcomingOther', { n: count });
    }
  }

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
    dateLabel.textContent = t('bookingForDate', { date: fmtDate(state.date) });
  }

  function setBookingDate(date) {
    state.date = date;
    dateInput.value = date;
    todayBtn.classList.toggle('active', date === todayStr());
    state.slot = null;
    bookingError.textContent = '';
    renderDateLabel();
    refreshAvailability();
  }

  todayBtn.addEventListener('click', () => setBookingDate(todayStr()));

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    if (dateInput.value < dateInput.min || dateInput.value > dateInput.max) {
      dateInput.value = state.date;
      return;
    }
    setBookingDate(dateInput.value);
  });

  document.querySelectorAll('input[name="visit_type"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.visitType = e.target.value;
    });
  });

  let availabilityData = null;

  async function refreshAvailability() {
    try {
      availabilityData = await apiFetch(`/api/availability?date=${encodeURIComponent(state.date)}`);
      renderSlots();
    } catch (err) {
      bookingError.textContent = translateError(err.message);
    }
  }

  function renderSlots() {
    slotGrid.querySelectorAll('.slot-card').forEach((card) => {
      const slot = card.dataset.slot;
      const info = availabilityData ? availabilityData[slot] : null;
      if (info) {
        card.querySelector('[data-field="available"]').textContent = info.available;
        card.querySelector('[data-field="capacity-label"]').textContent = t('ofTokens', { n: info.capacity });
      }
      const isFull = info && info.available <= 0;
      card.classList.toggle('full', !!isFull);
      card.classList.toggle('selected', state.slot === slot && !isFull);
    });
    confirmBtn.disabled = !state.slot;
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

  confirmBtn.addEventListener('click', async () => {
    if (!state.slot) return;
    bookingError.textContent = '';
    const patientName = nameInput.value.trim();
    if (patientName.length < 2) {
      bookingError.textContent = t('enterPatientName');
      return;
    }
    confirmBtn.disabled = true;
    try {
      const data = await apiFetch('/api/book', {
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
      showSuccess(data);
      fetchAppointments().then(updateBanner);
    } catch (err) {
      bookingError.textContent = translateError(err.message);
      confirmBtn.disabled = false;
      refreshAvailability();
    }
  });

  // ---------- Success ----------
  function showSuccess(data) {
    state.lastBooking = data;
    renderTicket();
    showView('success');
  }

  function renderTicket() {
    const b = state.lastBooking;
    if (!b) return;
    const setText = (id, text) => (document.getElementById(id).textContent = text);
    setText('ticket-name', b.patient_name);
    setText('ticket-date', fmtDate(b.appt_date));
    setText('ticket-session', slotLabel(b.slot));
    setText('ticket-visit', visitLabel(b.visit_type));
    setText('ticket-token', `#${b.token_number}`);
  }

  async function downloadTicket(b) {
    try {
      await TicketImage.save({
        title: t('tokenConfirmed'),
        clinic: 'St. Dominic Ortho Clinic',
        nameLabel: t('patientNameLabel'),
        name: b.patient_name,
        dateLabel: t('dateLabel'),
        date: fmtDate(b.appt_date),
        sessionLabel: t('sessionLabel'),
        session: slotLabel(b.slot),
        visitLabel: t('visitTypeLabel'),
        visit: visitLabel(b.visit_type),
        tokenLabel: t('tokenWord'),
        token: `#${b.token_number}`,
        note: t('showAtReception'),
        filename: `token-${b.token_number}-${b.slot}-${b.appt_date}.png`,
      });
    } catch (err) {
      alert(err.message);
    }
  }

  document.getElementById('success-download').addEventListener('click', () => downloadTicket(state.lastBooking));

  document.getElementById('success-another').addEventListener('click', () => {
    showView('booking');
    initBookingView();
  });

  document.getElementById('success-view').addEventListener('click', () => goToView('appointments'));

  // ---------- Appointments ----------
  const apptList = document.getElementById('appointments-list');
  const apptEmpty = document.getElementById('appointments-empty');

  async function fetchAppointments() {
    try {
      state.appointments = await apiFetch(`/api/my-appointments?phone=${encodeURIComponent(state.phone)}`);
    } catch (err) {
      state.appointments = [];
    }
    return state.appointments;
  }

  async function loadAppointments() {
    await fetchAppointments();
    renderAppointments();
    updateBanner();
  }

  function renderAppointments() {
    apptList.innerHTML = '';
    apptEmpty.hidden = state.appointments.length > 0;
    state.appointments.forEach((appt) => apptList.appendChild(renderAppointment(appt)));
  }

  function renderAppointment(appt) {
    const el = document.createElement('div');
    el.className = 'appt-item';

    const top = document.createElement('div');
    top.className = 'appt-top';
    top.innerHTML = `
      <span class="appt-token">${t('tokenLabel', { n: appt.token_number })}</span>
      <span class="badge ${appt.status}">${t(appt.status === 'confirmed' ? 'confirmed' : 'cancelled')}</span>
    `;

    const nameRow = document.createElement('div');
    nameRow.className = 'appt-name';
    nameRow.textContent = appt.patient_name;

    const dateRow = document.createElement('div');
    dateRow.className = 'appt-meta-row';
    dateRow.innerHTML = `${ICONS.calendar}<span>${fmtDate(appt.appt_date)}</span>`;

    const slotRow = document.createElement('div');
    slotRow.className = 'appt-meta-row';
    slotRow.innerHTML = `${ICONS.clock}<span>${visitLabel(appt.visit_type)} · ${slotLabel(appt.slot)}</span>`;

    el.append(top, nameRow, dateRow, slotRow);

    if (appt.status === 'confirmed') {
      const actions = document.createElement('div');
      actions.className = 'appt-actions';
      if (appt.appt_date >= todayStr()) {
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'btn';
        downloadBtn.innerHTML = `<span class="btn-icon-inline">${ICONS.download}</span>`;
        downloadBtn.append(t('downloadBtn'));
        downloadBtn.addEventListener('click', () => downloadTicket(appt));
        actions.appendChild(downloadBtn);
      }
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn danger';
      cancelBtn.textContent = t('cancelBtn');
      cancelBtn.addEventListener('click', () => cancelAppointment(appt.id));
      actions.appendChild(cancelBtn);
      el.appendChild(actions);
    }

    return el;
  }

  async function cancelAppointment(id) {
    if (!confirm(t('cancelConfirm'))) return;
    try {
      await apiFetch('/api/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, phone: state.phone }),
      });
      loadAppointments();
    } catch (err) {
      alert(translateError(err.message));
    }
  }

  // ---------- Install as app (PWA) ----------
  const installBtn = document.getElementById('install-btn');
  const iosHint = document.getElementById('ios-install-hint');
  let installPrompt = null;

  // Android/Chrome: the browser hands us a prompt we can trigger from our own button.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installBtn.hidden = true;
  });

  window.addEventListener('appinstalled', () => (installBtn.hidden = true));

  // iOS Safari has no install prompt, so show a one-time "Add to Home Screen" hint.
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (isIos && !isStandalone && localStorage.getItem('clinic_ios_hint_closed') !== '1') iosHint.hidden = false;
  document.getElementById('ios-install-close').addEventListener('click', () => {
    iosHint.hidden = true;
    localStorage.setItem('clinic_ios_hint_closed', '1');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
  }

  // ---------- Init ----------
  applyTranslations();
  if (state.phone) {
    enterApp();
  } else {
    showView('login');
  }
})();
