/* Sartaroshxona Mini App — Frontend Logic */

// ===== TELEGRAM SDK INIT =====
const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// Apply Telegram theme color to CSS variables
const tp = tg.themeParams || {};
const root = document.documentElement;
if (tp.bg_color)            root.style.setProperty('--bg', tp.bg_color);
if (tp.text_color)          root.style.setProperty('--text', tp.text_color);
if (tp.hint_color)          root.style.setProperty('--hint', tp.hint_color);
if (tp.link_color)          root.style.setProperty('--link', tp.link_color);
if (tp.button_color)        root.style.setProperty('--btn', tp.button_color);
if (tp.button_text_color)   root.style.setProperty('--btn-text', tp.button_text_color);
if (tp.secondary_bg_color)  root.style.setProperty('--secondary-bg', tp.secondary_bg_color);

// ===== STATE =====
let currentUser = null;
let schedule = [];
let selectedDate = null;
let selectedTime = null;

const DAYS_UZ = ['Yak', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sha'];
const MONTHS_UZ = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

// ===== API HELPERS =====
async function apiGet(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Xatolik' }));
    throw new Error(err.detail || 'Xatolik');
  }
  return res.json();
}

function encodedInitData() {
  return encodeURIComponent(tg.initData);
}

// ===== UI HELPERS =====
function showLoading() { document.getElementById('loading').classList.remove('hidden'); }
function hideLoading() { document.getElementById('loading').classList.add('hidden'); }

function showToast(msg, duration = 2500) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), duration);
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getDate()} ${MONTHS_UZ[d.getMonth()]}`;
}

function formatDateFull(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = DAYS_UZ[d.getDay()];
  return `${d.getDate()} ${MONTHS_UZ[d.getMonth()]} (${day})`;
}

// ===== PAGE ROUTING =====
function navigateTo(pageName) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById('page-' + pageName).classList.add('active');
  document.querySelector(`.nav-btn[data-page="${pageName}"]`).classList.add('active');

  if (pageName === 'book')      loadBookPage();
  if (pageName === 'bookings')  loadBookingsPage();
  if (pageName === 'cashback')  loadCashbackPage();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => navigateTo(btn.dataset.page));
});

// ===== BOOK PAGE =====
async function loadBookPage() {
  selectedDate = null;
  selectedTime = null;
  document.getElementById('time-slots').classList.add('hidden');
  document.getElementById('booking-confirm').classList.add('hidden');

  if (schedule.length === 0) {
    try {
      schedule = await apiGet('/api/schedule');
    } catch (e) {
      showToast('Jadval yuklanmadi');
    }
  }

  renderDateChips();
}

function renderDateChips() {
  const picker = document.getElementById('date-picker');
  picker.innerHTML = '';

  const activeDays = new Set(schedule.map(s => s.day_of_week));

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);

    const dateStr = d.toISOString().split('T')[0];
    // JS getDay(): 0=Sun..6=Sat; Python weekday(): 0=Mon..6=Sun
    const pyDay = (d.getDay() + 6) % 7;
    const closed = !activeDays.has(pyDay);

    const chip = document.createElement('button');
    chip.className = 'date-chip' + (closed ? ' closed' : '');
    chip.dataset.date = dateStr;
    chip.innerHTML = `
      <span class="chip-day">${DAYS_UZ[d.getDay()]}</span>
      <span class="chip-date">${d.getDate()}</span>
      <span class="chip-month">${MONTHS_UZ[d.getMonth()]}</span>
    `;

    if (!closed) {
      chip.addEventListener('click', () => selectDate(dateStr, chip));
    }

    picker.appendChild(chip);
  }
}

async function selectDate(dateStr, chipEl) {
  document.querySelectorAll('.date-chip').forEach(c => c.classList.remove('selected'));
  chipEl.classList.add('selected');

  selectedDate = dateStr;
  selectedTime = null;
  document.getElementById('booking-confirm').classList.add('hidden');

  const slotsSection = document.getElementById('time-slots');
  const grid = document.getElementById('slots-grid');

  slotsSection.classList.remove('hidden');
  grid.innerHTML = '<p class="no-slots">Yuklanmoqda...</p>';

  try {
    const slots = await apiGet('/api/slots?date=' + dateStr);
    if (slots.length === 0) {
      grid.innerHTML = '<p class="no-slots">Bu kunda bo\'sh vaqt yo\'q</p>';
    } else {
      grid.innerHTML = '';
      slots.forEach(slot => {
        const btn = document.createElement('button');
        btn.className = 'slot-btn';
        btn.textContent = slot;
        btn.addEventListener('click', () => selectTime(slot, btn));
        grid.appendChild(btn);
      });
    }
  } catch (e) {
    grid.innerHTML = '<p class="no-slots">Xatolik yuz berdi</p>';
  }
}

function selectTime(time, btnEl) {
  document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  btnEl.classList.add('selected');
  selectedTime = time;

  document.getElementById('confirm-date').textContent = formatDateFull(selectedDate);
  document.getElementById('confirm-time').textContent = time;
  document.getElementById('booking-confirm').classList.remove('hidden');

  // Scroll to confirm button
  document.getElementById('booking-confirm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.getElementById('btn-confirm-book').addEventListener('click', async () => {
  if (!selectedDate || !selectedTime) return;

  if (!tg.initData) {
    showToast('Telegram orqali oching');
    return;
  }

  tg.showConfirm(
    `${formatDateFull(selectedDate)}\n${selectedTime} — Band qilishni tasdiqlaysizmi?`,
    async (confirmed) => {
      if (!confirmed) return;

      const btn = document.getElementById('btn-confirm-book');
      btn.disabled = true;

      try {
        await apiPost('/api/book', {
          initData: tg.initData,
          date: selectedDate,
          time: selectedTime,
        });

        tg.showPopup({
          title: '✅ Band qilindi!',
          message: `${formatDateFull(selectedDate)}, soat ${selectedTime}`,
          buttons: [{ type: 'ok' }]
        });

        // Reset booking form
        selectedDate = null;
        selectedTime = null;
        document.getElementById('time-slots').classList.add('hidden');
        document.getElementById('booking-confirm').classList.add('hidden');
        document.querySelectorAll('.date-chip').forEach(c => c.classList.remove('selected'));

      } catch (e) {
        showToast('❌ ' + (e.message || 'Xatolik'));
      } finally {
        btn.disabled = false;
      }
    }
  );
});

// ===== MY BOOKINGS PAGE =====
async function loadBookingsPage() {
  const list = document.getElementById('bookings-list');
  list.innerHTML = '<p class="no-slots">Yuklanmoqda...</p>';

  if (!tg.initData) {
    list.innerHTML = '<p class="no-slots">Telegram orqali oching</p>';
    return;
  }

  try {
    const bookings = await apiGet('/api/bookings?initData=' + encodedInitData());

    if (bookings.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>Hozircha band yo'q</p>
        </div>`;
      return;
    }

    list.innerHTML = '';
    bookings.forEach(b => {
      const card = document.createElement('div');
      card.className = 'booking-card';
      card.innerHTML = `
        <div class="booking-card-header">
          <div>
            <div class="booking-datetime">${formatDateFull(b.booking_date)} — ${b.booking_time}</div>
            <div class="booking-service">💈 ${b.service || 'Soch olish'}</div>
          </div>
          <button class="btn-cancel" data-id="${b.id}">Bekor</button>
        </div>`;
      list.appendChild(card);
    });

    // Cancel buttons
    list.querySelectorAll('.btn-cancel').forEach(btn => {
      btn.addEventListener('click', () => cancelBooking(parseInt(btn.dataset.id)));
    });

  } catch (e) {
    list.innerHTML = '<p class="no-slots">Xatolik yuz berdi</p>';
  }
}

async function cancelBooking(bookingId) {
  tg.showConfirm('Bu bandni bekor qilmoqchimisiz?', async (confirmed) => {
    if (!confirmed) return;
    try {
      await apiPost('/api/cancel', { initData: tg.initData, booking_id: bookingId });
      showToast('✅ Band bekor qilindi');
      loadBookingsPage();
    } catch (e) {
      showToast('❌ ' + (e.message || 'Xatolik'));
    }
  });
}

// ===== CASHBACK PAGE =====
async function loadCashbackPage() {
  const card = document.getElementById('cashback-card');
  card.innerHTML = '<p class="no-slots">Yuklanmoqda...</p>';

  if (!tg.initData) {
    card.innerHTML = '<p class="no-slots">Telegram orqali oching</p>';
    return;
  }

  try {
    const stats = await apiGet('/api/stats?initData=' + encodedInitData());

    card.innerHTML = `
      <div class="balance-card">
        <div class="balance-label">Keshbek balansi</div>
        <div class="balance-amount">${stats.cashback_balance.toLocaleString()}</div>
        <div class="balance-currency">so'm</div>
      </div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.visit_count}</div>
          <div class="stat-label">Tashriflar</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.total_spent.toLocaleString()}</div>
          <div class="stat-label">Jami xarajat (so'm)</div>
        </div>
      </div>
      <div class="cashback-info">
        💡 Har bir tashrifda <strong>10% keshbek</strong> olasiz
      </div>`;
  } catch (e) {
    card.innerHTML = '<p class="no-slots">Xatolik yuz berdi</p>';
  }
}

// ===== INIT =====
async function init() {
  showLoading();
  try {
    if (tg.initData) {
      await apiPost('/api/auth', { initData: tg.initData });
    }
    // Preload schedule
    schedule = await apiGet('/api/schedule');
  } catch (e) {
    // Non-fatal: app still works without pre-auth
  } finally {
    hideLoading();
    loadBookPage();
  }
}

init();
