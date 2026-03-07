/* ============================================================
   KIVO ADMIN — Shared App Logic (API-backed)
   ============================================================ */

const KA = {

  // ─── IN-MEMORY CACHE (populated by _bootstrap()) ──────────
  _cache: {
    klublar: [], filiallar: [], viloyatlar: [], tumanlar: [],
    tariflar: [], agentlar: [], rollar: [], foydalanuvchilar: [],
    valyutalar: [], kategoriyalar: [], settings: {}
  },

  // ─── PERSISTENCE HELPERS ──────────────────────────────────
  _db() {
    const raw = localStorage.getItem('kivoAdminData');
    if (!raw) return this._seed();
    try { return JSON.parse(raw); } catch (e) { return this._seed(); }
  },
  _save(db) {
    localStorage.setItem('kivoAdminData', JSON.stringify(db));
    // Re-verify cache matches DB for consistency
    this._bootstrap();
  },
  _seed() {
    const seed = {
      clubs: [
        { id: 'c1', nomi: 'Kivo Club Demo', slug: 'admin', password: 'admin123', rahbar: 'Jasur R.', telefon: '90-123-45-67', viloyat: 'Toshkent sh.', holat: 'Faol', sana: new Date().toISOString().slice(0, 10) }
      ],
      branches: [
        { id: 'f1', klubId: 'c1', nomi: 'Markaziy filial', manzil: 'Yunusobod', admin: 'Jasur', tarifId: 't1', holat: 'Faol', sana: new Date().toISOString().slice(0, 10) }
      ],
      regions: [
        { id: 'v1', nomi: 'Toshkent sh.' }, { id: 'v2', nomi: 'Toshkent viloyati' }, { id: 'v3', nomi: 'Samarqand' }
      ],
      districts: [
        { id: 'd1', viloyatId: 'v1', nomi: 'Yunusobod tumani' }, { id: 'd2', viloyatId: 'v1', nomi: 'Chilonzor tumani' }
      ],
      tariffs: [
        { id: 't1', nomi: 'Boshlang\'ich', narx: 150000, muddat: 30, holat: 'Faol', xususiyatlar: ['CRM tizimi'] },
        { id: 't2', nomi: 'Premium', narx: 299000, muddat: 30, holat: 'Faol', xususiyatlar: ['CRM', 'Analitika'] }
      ],
      agents: [
        { id: 'a1', klubId: 'c1', ism: 'Aziz A.', telefon: '99-123-45-67', username: 'aziz', password: 'aziz123', rol: 'Administrator', jadval: 'Juft kunlar', viloyat: 'Toshkent sh.', tuman: '', holat: 'Faol', sana: new Date().toISOString().slice(0, 10) },
        { id: 'a2', klubId: 'c1', ism: 'Malika S.', telefon: '99-234-56-78', username: 'malika', password: 'malika123', rol: 'Kassir', jadval: 'Toq kunlar', viloyat: 'Toshkent sh.', tuman: '', holat: 'Faol', sana: new Date().toISOString().slice(0, 10) }
      ],
      roles: [], users: [], currencies: [], categories: [], settings: {}
    };
    localStorage.setItem('kivoAdminData', JSON.stringify(seed));
    return seed;
  },

  // Getters/setters sync with DB
  _get(key) { return this._db()[key] || []; },
  _set(key, val) { const db = this._db(); db[key] = val; this._save(db); },

  get klublar() { return this._get('clubs'); },
  set klublar(v) { this._set('clubs', v); },
  get filiallar() { return this._get('branches'); },
  set filiallar(v) { this._set('branches', v); },
  get viloyatlar() { return this._get('regions'); },
  set viloyatlar(v) { this._set('regions', v); },
  get tumanlar() { return this._get('districts'); },
  set tumanlar(v) { this._set('districts', v); },
  get tariflar() { return this._get('tariffs'); },
  set tariflar(v) { this._set('tariffs', v); },
  get agentlar() { return this._get('agents'); },
  set agentlar(v) { this._set('agents', v); },
  get rollar() { return this._get('roles'); },
  set rollar(v) { this._set('roles', v); },
  get foydalanuvchilar() { return this._get('users'); },
  set foydalanuvchilar(v) { this._set('users', v); },
  get valyutalar() { return this._get('currencies'); },
  set valyutalar(v) { this._set('currencies', v); },
  get kategoriyalar() { return this._get('categories'); },
  set kategoriyalar(v) { this._set('categories', v); },
  get settings() { return this._db().settings || {}; },
  set settings(v) { const db = this._db(); db.settings = v; this._save(db); },

  // ─── LOCALSTORAGE API MOCK (deprecated in favor of direct cache access) ───
  async _api(method, path, body) {
    const db = this._db();
    const save = () => this._save(db);
    // ... logic is now handled by getters/setters but we keep it for bootstrap compatibility if needed
    return null;
  },

  // ─── BOOTSTRAP ────────────────────────────────────────────
  async _bootstrap() {
    const db = this._db();
    this._cache = {
      klublar: db.clubs || [],
      filiallar: db.branches || [],
      viloyatlar: db.regions || [],
      tumanlar: db.districts || [],
      tariflar: db.tariffs || [],
      agentlar: db.agents || [],
      rollar: db.roles || [],
      foydalanuvchilar: db.users || [],
      valyutalar: db.currencies || [],
      kategoriyalar: db.categories || [],
      settings: db.settings || {}
    };
  },

  // ─── AUTH ─────────────────────────────────────────────────
  get isLoggedIn() {
    // We can't read httpOnly cookies from JS, so rely on a flag set after login
    return !!sessionStorage.getItem('kivoAdminLoggedIn');
  },

  // Store user info returned from /api/auth/me
  _authUser: null,
  get authUser() { return this._authUser; },

  async login(username, password) {
    if (username === 'admin' && password === 'admin123') {
      this._authUser = { username: 'admin', name: 'Admin', role: 'Super Admin' };
      sessionStorage.setItem('kivoAdminLoggedIn', '1');
      return true;
    }
    return false;
  },

  logout() {
    sessionStorage.removeItem('kivoAdminLoggedIn');
    window.location.href = 'login.html';
  },

  async requireAuth() {
    if (!this.isLoggedIn) {
      window.location.href = 'login.html';
      return false;
    }
    this._authUser = { username: 'admin', name: 'Admin', role: 'Super Admin' };
    return true;
  },

  // ─── ID / UTILS ───────────────────────────────────────────
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

  formatDate(str) {
    if (!str) return '—';
    try {
      return new Date(str).toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return str; }
  },

  today() { return new Date().toISOString().slice(0, 10); },
  num(n) {
    const num = Number(n || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  },

  // Format number input as user types (for input fields)
  formatNumberInput(input) {
    let value = input.value.replace(/\s/g, ''); // Remove all spaces
    if (value && !isNaN(value)) {
      // Format with spaces
      input.value = value.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }
  },

  // Get raw number value from formatted input
  getNumberValue(input) {
    return Number(input.value.replace(/\s/g, '')) || 0;
  },

  // ─── GLOBAL SEARCH ────────────────────────────────────────
  globalSearch(query) {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();
    const results = [];

    // Search Klublar
    this.klublar.forEach(k => {
      if (k.nomi?.toLowerCase().includes(q) || k.slug?.toLowerCase().includes(q) || k.rahbar?.toLowerCase().includes(q)) {
        results.push({ type: 'Klub', icon: '🏢', title: k.nomi, subtitle: k.rahbar, link: `klub-detail.html?id=${k.id}` });
      }
    });

    // Search Filiallar
    this.filiallar.forEach(f => {
      const klub = this.klublar.find(k => k.id === f.klubId);
      if (f.nomi?.toLowerCase().includes(q) || f.manzil?.toLowerCase().includes(q)) {
        results.push({ type: 'Filial', icon: '🏬', title: f.nomi, subtitle: klub?.nomi || '', link: `filial-detail.html?id=${f.id}` });
      }
    });

    // Search Tariflar
    this.tariflar.forEach(t => {
      if (t.nomi?.toLowerCase().includes(q)) {
        results.push({ type: 'Tarif', icon: '🏷️', title: t.nomi, subtitle: `${this.num(t.narx)} so'm`, link: `tariflar.html` });
      }
    });

    // Search Viloyatlar
    this.viloyatlar.forEach(v => {
      if (v.nomi?.toLowerCase().includes(q)) {
        results.push({ type: 'Viloyat', icon: '🗺️', title: v.nomi, subtitle: 'Hudud', link: `viloyatlar.html` });
      }
    });

    return results.slice(0, 10); // Limit to 10 results
  },

  // ─── NOTIFICATIONS ────────────────────────────────────────
  _notifications: [],

  get notifications() {
    const stored = localStorage.getItem('kivoAdminNotifications');
    if (stored) {
      try {
        this._notifications = JSON.parse(stored);
      } catch (e) {
        this._notifications = [];
      }
    }
    return this._notifications;
  },

  set notifications(val) {
    this._notifications = val;
    localStorage.setItem('kivoAdminNotifications', JSON.stringify(val));
    this.updateNotificationBadge();
  },

  addNotification(title, message, type = 'info', link = null) {
    const notif = {
      id: this.uid(),
      title,
      message,
      type, // info, success, warning, error
      link,
      read: false,
      timestamp: new Date().toISOString()
    };
    this.notifications = [notif, ...this.notifications].slice(0, 50); // Keep last 50
    this.updateNotificationBadge();
  },

  markNotificationRead(id) {
    this.notifications = this.notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
  },

  clearAllNotifications() {
    this.notifications = [];
  },

  getUnreadCount() {
    return this.notifications.filter(n => !n.read).length;
  },

  updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    const count = this.getUnreadCount();
    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  },

  timeAgo(timestamp) {
    if (!timestamp) return 'Hozir';
    const now = new Date();
    const past = new Date(timestamp);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Hozir';
    if (diffMins < 60) return `${diffMins} daqiqa oldin`;
    if (diffHours < 24) return `${diffHours} soat oldin`;
    if (diffDays < 7) return `${diffDays} kun oldin`;
    return past.toLocaleDateString('uz-UZ');
  },

  initials(name) {
    if (!name) return '?';
    return name.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  },

  color(str) {
    const palette = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97706', '#059669', '#0284c7', '#9333ea'];
    let h = 0;
    for (const c of (str || 'A')) h = ((h << 5) - h) + c.charCodeAt(0);
    return palette[Math.abs(h) % palette.length];
  },

  badge(holat) {
    const map = {
      'Faol': 'success', 'Bloklangan': 'danger',
      'Kutilmoqda': 'warning', 'Nofaol': 'gray', "Qo'shilgan": 'info'
    };
    const cls = map[holat] || 'gray';
    return `<span class="badge badge-${cls} badge-dot">${holat}</span>`;
  },

  // ─── TOAST ────────────────────────────────────────────────
  toast(msg, type = 'success') {
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    let container = document.getElementById('toast-container');
    if (!container) {
      container = Object.assign(document.createElement('div'), { id: 'toast-container' });
      document.body.appendChild(container);
    }
    const el = Object.assign(document.createElement('div'), {
      className: `toast ${type}`,
      innerHTML: `<span>${icons[type] || '✅'}</span><span>${msg}</span>`
    });
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  },

  // ─── MODAL ────────────────────────────────────────────────
  openModal(id) { document.getElementById(id)?.classList.add('active'); },

  closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('active');
    el.querySelectorAll('form').forEach(f => f.reset());
    el.querySelectorAll('[data-edit-id]').forEach(e => e.removeAttribute('data-edit-id'));
  },

  closeAllModals() {
    document.querySelectorAll('.modal-overlay.active').forEach(m => {
      m.classList.remove('active');
      m.querySelectorAll('form').forEach(f => f.reset());
    });
  },

  // ─── SEED (no-op — seeding is done server-side) ───────────
  seed() { },

  // ─── SIDEBAR HTML ─────────────────────────────────────────
  getSidebar() {
    const u = this._authUser || { name: 'Admin', role: 'Super Admin' };
    const av = this.initials(u.name || u.username);
    const bg = this.color(u.name);
    return `
    <a href="dashboard.html" class="sidebar-logo">
      <div class="logo-icon">K</div>
      <span class="logo-text">Kivo</span>
      <span class="logo-badge">Admin</span>
    </a>
    <nav class="sidebar-nav">
      <a href="dashboard.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
        Boshqaruv paneli
      </a>
      <div class="nav-spacer"></div>
      <div class="nav-section-title">Boshqaruv</div>
      <a href="klublar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        Klublar
      </a>
      <a href="viloyatlar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
        Viloyat va tumanlar
      </a>
      <a href="tariflar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
        Tariflar
      </a>
      <a href="agentlar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        Agentlar
      </a>
      <div class="nav-spacer"></div>
      <div class="nav-section-title">Konfiguratsiya</div>
      <a href="rollar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        Rollar va ruxsatlar
      </a>
      <a href="valyuta.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        Valyuta
      </a>
      <a href="kategoriyalar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
        Kategoriyalar
      </a>
      <a href="sozlamalar.html" class="nav-link">
        <svg class="nav-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        Sozlamalar
      </a>
    </nav>
    <div class="sidebar-user">
      <div class="user-avatar" style="background:${bg}">${av}</div>
      <div class="user-info">
        <div class="user-name">${u.name || u.username}</div>
        <div class="user-role">${u.role || 'Admin'}</div>
      </div>
      <button class="logout-btn" title="Chiqish" onclick="KA.logout()">
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      </button>
    </div>`;
  },

  injectSidebar() {
    const el = document.getElementById('sidebarEl');
    if (el) el.innerHTML = this.getSidebar();
  },

  setActiveNav() {
    const page = window.location.pathname.split('/').pop() || 'dashboard.html';
    document.querySelectorAll('.nav-link').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (href === page || (href !== '#' && page.startsWith(href.replace('.html', '')))) {
        a.classList.add('active');
      }
    });
  },

  renderUser() {
    const u = this._authUser;
    if (!u) return;
    const nm = document.querySelector('.sidebar-user .user-name');
    const rl = document.querySelector('.sidebar-user .user-role');
    const av = document.querySelector('.sidebar-user .user-avatar');
    if (nm) nm.textContent = u.name || u.username;
    if (rl) rl.textContent = u.role || 'Admin';
    if (av) {
      av.textContent = this.initials(u.name || u.username);
      av.style.background = this.color(u.name);
    }
  },

  // ─── INIT ─────────────────────────────────────────────────
  async init() {
    const authed = await this.requireAuth();
    if (!authed) return;

    await this._bootstrap();

    this.injectSidebar();
    this.setActiveNav();
    this.renderUser();

    // Close modal on overlay click
    document.querySelectorAll('.modal-overlay').forEach(o => {
      o.addEventListener('click', e => { if (e.target === o) this.closeAllModals(); });
    });

    // ESC closes modals
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.closeAllModals();
    });

    // Signal to page scripts that data is ready
    document.dispatchEvent(new CustomEvent('ka:ready'));
  }
};

document.addEventListener('DOMContentLoaded', () => KA.init());
