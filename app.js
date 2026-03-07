// ==========================================
// KIVO GYM MANAGEMENT - MAIN APPLICATION
// ==========================================

// Application State (in-memory cache — populated from API on load)
const AppState = {
    currentPage: 'dashboard',
    customers: [],
    plans: [],
    products: [],
    sales: [],
    visits: [],
    settings: {
        gymName: 'Kivo Club',
        currency: 'UZS',
        timezone: 'Asia/Tashkent',
        discounts: { m1: 0, m3: 10, m6: 15, m12: 25 },
        uiPerfs: { moliyaRowsPerPage: 10 }
    }
};

// ==========================================
// API CLIENT
// ==========================================

const API = {
    _db() {
        const klubId = localStorage.getItem('kivoGymKlubId') || 'default';
        const key = `kivo_gym_data_${klubId}`;
        const d = localStorage.getItem(key);
        if (!d) return {
            customers: [], plans: [], products: [],
            sales: [], visits: [],
            settings: JSON.parse(JSON.stringify(AppState.settings))
        };
        try {
            const db = JSON.parse(d);
            // Ensure all required top-level keys exist
            if (!db.customers) db.customers = [];
            if (!db.plans) db.plans = [];
            if (!db.products) db.products = [];
            if (!db.sales) db.sales = [];
            if (!db.visits) db.visits = [];
            if (!db.settings) db.settings = JSON.parse(JSON.stringify(AppState.settings));
            else {
                // Ensure internal settings like discounts and uiPerfs exist
                if (!db.settings.discounts) db.settings.discounts = AppState.settings.discounts;
                if (!db.settings.uiPerfs) db.settings.uiPerfs = AppState.settings.uiPerfs;
            }
            return db;
        } catch (e) {
            console.error('Data corruption detected, resetting to defaults', e);
            return { customers: [], plans: [], products: [], sales: [], visits: [], settings: JSON.parse(JSON.stringify(AppState.settings)) };
        }
    },
    _save(d) {
        const klubId = localStorage.getItem('kivoGymKlubId') || 'default';
        const key = `kivo_gym_data_${klubId}`;
        localStorage.setItem(key, JSON.stringify(d));
    },
    async get(path) {
        const db = this._db();
        if (path === '/customers') return db.customers;
        if (path === '/plans') return db.plans;
        if (path === '/products') return db.products;
        if (path === '/sales') return db.sales;
        if (path === '/visits') return db.visits;
        if (path === '/settings') return db.settings;
        return null;
    },
    async post(path, body) {
        const db = this._db();
        body.id = Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
        body.createdAt = new Date().toISOString();
        if (path === '/customers') db.customers.push(body);
        if (path === '/plans') db.plans.push(body);
        if (path === '/products') db.products.push(body);
        if (path === '/sales') db.sales.push(body);
        if (path === '/visits') db.visits.push(body);
        this._save(db);
        return body;
    },
    async put(path, body) {
        const db = this._db();
        let list;
        if (path.startsWith('/customers/')) list = db.customers;
        else if (path.startsWith('/plans/')) list = db.plans;
        else if (path.startsWith('/products/')) list = db.products;

        if (list) {
            const id = path.split('/').pop();
            const idx = list.findIndex(i => String(i.id) === String(id));
            if (idx !== -1) {
                list[idx] = { ...list[idx], ...body, updatedAt: new Date().toISOString() };
                this._save(db);
                return list[idx];
            }
        } else if (path === '/settings') {
            db.settings = { ...db.settings, ...body };
            this._save(db);
            return db.settings;
        }
        return null;
    },
    async del(path) {
        const db = this._db();
        let list;
        if (path.startsWith('/customers/')) list = db.customers;
        else if (path.startsWith('/plans/')) list = db.plans;
        else if (path.startsWith('/products/')) list = db.products;

        if (list) {
            const id = path.split('/').pop();
            const idx = list.findIndex(i => String(i.id) === String(id));
            if (idx !== -1) {
                list.splice(idx, 1);
                this._save(db);
                return true;
            }
        }
        return false;
    }
};

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🏋️ Kivo Gym Management System initialized');

    // Auth guard — if not authenticated, redirect to login
    const authed = await gymRequireAuth();
    if (!authed) return;

    // Initialize UI
    startTimer();
    setupNavigation();
    setupEventListeners();
    initNotifications();
    initSidebarCollapse();
    initLogoutButton();

    // Load data from API, then render page
    await bootstrapApp();
});

// ==========================================
// DATA MANAGEMENT (API-backed)
// ==========================================

async function bootstrapApp() {
    try {
        const [customers, plans, products, sales, visits, settings] = await Promise.all([
            API.get('/customers'),
            API.get('/plans'),
            API.get('/products'),
            API.get('/sales'),
            API.get('/visits'),
            API.get('/settings')
        ]);
        if (customers === null) return; // 401 already redirected
        AppState.customers = customers || [];
        AppState.plans = plans || [];
        AppState.products = products || [];
        AppState.sales = sales || [];
        AppState.visits = visits || [];
        AppState.settings = settings || AppState.settings;
        console.log('✅ Data loaded from API');
        renderPage();
        updateNotifBadge();
        // Notify page-specific scripts that data is ready
        window._appDataReady = true;
        if (typeof window.onDataLoaded === 'function') window.onDataLoaded();
    } catch (error) {
        console.error('❌ Error loading data:', error);
    }
}

// kept as no-op for backward compat (page scripts that call saveAppData)
function saveAppData() { }

// Page scripts call this instead of rendering directly.
// If data is already loaded, runs fn immediately; otherwise waits for bootstrapApp.
function onAppReady(fn) {
    if (window._appDataReady) { fn(); }
    else { window.onDataLoaded = fn; }
}

// ==========================================
// TIMER FUNCTIONALITY
// ==========================================

function startTimer() {
    function updateTimer() {
        const timerElement = document.getElementById('timer');
        if (timerElement) {
            timerElement.textContent = new Date().toLocaleTimeString('uz-UZ', {
                timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
        }
    }
    updateTimer();
    setInterval(updateTimer, 1000);
}

// ==========================================
// NAVIGATION
// ==========================================

function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            const pages = ['dashboard', 'customers', 'plans', 'shop', 'motivation', 'settings'];
            navigateTo(pages[index]);
        });
    });
}

function navigateTo(page) {
    AppState.currentPage = page;
    if (page !== 'dashboard') {
        showNotification(`${page.charAt(0).toUpperCase() + page.slice(1)} sahifasi tez orada qo'shiladi!`, 'info');
    }
    renderPage();
}

function renderPage() {
    console.log(`🎨 Rendering page: ${AppState.currentPage}`);
}

// ==========================================
// MOBILE MENU TOGGLE
// ==========================================

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {
    const alertAction = document.querySelector('.alert-action');
    if (alertAction) {
        alertAction.addEventListener('click', () => navigateTo('plans'));
    }
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        background: ${type === 'success' ? 'var(--color-success)' :
            type === 'error' ? 'var(--color-error)' :
                type === 'warning' ? 'var(--color-warning)' :
                    'var(--color-info)'};
        color: var(--color-bg-primary);
        padding: var(--spacing-md) var(--spacing-xl);
        border-radius: var(--radius-lg);
        box-shadow: 0 10px 40px -10px rgba(0,0,0,0.5), 0 0 20px ${type === 'success' ? 'var(--color-primary-glow)' : 'rgba(0,0,0,0.2)'};
        z-index: 9999;
        font-weight: 600;
        animation: slideInNotification 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        max-width: 400px;
        border: 1px solid rgba(255,255,255,0.1);
        display: flex;
        align-items: center;
        gap: 12px;
    `;
    let icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
    notification.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.transition = 'all 0.3s ease-in';
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(20px)';
        setTimeout(() => {
            if (document.body.contains(notification)) document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// ==========================================
// ADMINISTRATOR TRACKING
// ==========================================

function getCurrentAdministrator() {
    return {
        administratorId: localStorage.getItem('kivoGymAdminId') || null,
        administrator: localStorage.getItem('kivoGymAdminName') || 'Avtomatik',
        administratorRole: localStorage.getItem('kivoGymAdminRole') || 'Rahbar'
    };
}

// ==========================================
// CUSTOMER MANAGEMENT (async, API-backed)
// ==========================================

async function addCustomer(customerData) {
    // Add administrator tracking
    const adminInfo = getCurrentAdministrator();
    const dataWithAdmin = { ...customerData, ...adminInfo };

    const saved = await API.post('/customers', dataWithAdmin);
    if (!saved) return null;
    AppState.customers.push(saved);
    showNotification("Mijoz muvaffaqiyatli qo'shildi!", 'success');
    return saved;
}

function getCustomers() {
    return AppState.customers;
}

async function updateCustomer(id, updates) {
    const saved = await API.put('/customers/' + id, updates);
    if (!saved) return null;
    const index = AppState.customers.findIndex(c => c.id === id);
    if (index !== -1) AppState.customers[index] = saved;
    showNotification("Mijoz ma'lumotlari yangilandi!", 'success');
    return saved;
}

async function deleteCustomer(id) {
    const result = await API.del('/customers/' + id);
    if (!result) return false;
    AppState.customers = AppState.customers.filter(c => c.id !== id);
    showNotification("Mijoz o'chirildi!", 'success');
    return true;
}

// ==========================================
// PLAN MANAGEMENT (async, API-backed)
// ==========================================

async function addPlan(planData) {
    const saved = await API.post('/plans', planData);
    if (!saved) return null;
    AppState.plans.push(saved);
    showNotification("Tarif muvaffaqiyatli qo'shildi!", 'success');
    return saved;
}

function getPlans() {
    return AppState.plans;
}

async function updatePlan(id, updates) {
    const saved = await API.put('/plans/' + id, updates);
    if (!saved) return null;
    const index = AppState.plans.findIndex(p => p.id === id);
    if (index !== -1) AppState.plans[index] = saved;
    showNotification('Tarif yangilandi!', 'success');
    return saved;
}

async function deletePlan(id) {
    const result = await API.del('/plans/' + id);
    if (!result) return false;
    AppState.plans = AppState.plans.filter(p => p.id !== id);
    showNotification("Tarif o'chirildi!", 'success');
    return true;
}

// ==========================================
// PRODUCT/SHOP MANAGEMENT (async, API-backed)
// ==========================================

async function addProduct(productData) {
    // Add administrator tracking
    const adminInfo = getCurrentAdministrator();
    const dataWithAdmin = { ...productData, ...adminInfo };

    const saved = await API.post('/products', dataWithAdmin);
    if (!saved) return null;
    AppState.products.push(saved);
    showNotification("Mahsulot muvaffaqiyatli qo'shildi!", 'success');
    return saved;
}

function getProducts() {
    return AppState.products;
}

async function updateProduct(id, updates) {
    const saved = await API.put('/products/' + id, updates);
    if (!saved) return null;
    const index = AppState.products.findIndex(p => p.id === id);
    if (index !== -1) AppState.products[index] = saved;
    showNotification('Mahsulot yangilandi!', 'success');
    return saved;
}

async function deleteProduct(id) {
    const result = await API.del('/products/' + id);
    if (!result) return false;
    AppState.products = AppState.products.filter(p => p.id !== id);
    showNotification("Mahsulot o'chirildi!", 'success');
    return true;
}

function getSales() {
    return AppState.sales;
}

function getVisits() {
    return AppState.visits;
}

async function recordSale(saleData) {
    // Add administrator tracking
    const adminInfo = getCurrentAdministrator();
    const dataWithAdmin = { ...saleData, ...adminInfo };

    const saved = await API.post('/sales', dataWithAdmin);
    if (!saved) return null;
    AppState.sales.unshift(saved);
    // Decrement local stock and persist to localStorage
    if (saleData.productId && saleData.qty) {
        const p = AppState.products.find(pr => String(pr.id) === String(saleData.productId));
        if (p) {
            p.quantity = Math.max(0, (Number(p.quantity) || 0) - Number(saleData.qty));
            // Persist the updated quantity to localStorage
            await API.put('/products/' + p.id, { quantity: p.quantity });
        }
    }
    showNotification('Savdo qayd etildi!', 'success');
    return saved;
}

async function checkIn(customerId) {
    const c = AppState.customers.find(i => String(i.id) === String(customerId));
    if (!c) return false;

    const timestamp = new Date().toISOString();
    // Add administrator tracking
    const adminInfo = getCurrentAdministrator();

    const visit = {
        customerId: c.id,
        customerName: `${c.firstName || ''} ${c.familyName || ''}`.trim(),
        timestamp,
        type: 'visit',
        ...adminInfo
    };

    await API.post('/visits', visit);
    await API.put(`/customers/${c.id}`, { lastVisit: timestamp });

    // Update local state
    c.lastVisit = timestamp;
    AppState.visits.unshift(visit);

    showNotification('Tashrif muvaffaqiyatli qayd etildi!', 'success');
    return true;
}

async function updateSettings(updates) {
    await API.put('/settings', { ...AppState.settings, ...updates });
    AppState.settings = { ...AppState.settings, ...updates };
    showNotification('Sozlamalar saqlandi!', 'success');
}

function getSettings() {
    return AppState.settings;
}

// ==========================================
// STATISTICS (reads from AppState cache)
// ==========================================

function getStats() {
    const today = new Date().toDateString();
    const todaySales = AppState.sales.filter(sale => {
        const d = new Date(sale.date || sale.timestamp || sale.createdAt);
        return !isNaN(d.getTime()) && d.toDateString() === today;
    });
    return {
        totalCustomers: AppState.customers.length,
        dailyIncome: todaySales.reduce((sum, s) => sum + (s.amount || 0), 0),
        activeSubscriptions: AppState.customers.filter(c =>
            c.subscriptionEnd && new Date(c.subscriptionEnd) > new Date()).length,
        barSales: todaySales.filter(s => s.type === 'bar').reduce((sum, s) => sum + (s.amount || 0), 0),
        todaySalesCount: todaySales.length
    };
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatCurrency(amount) {
    return `${amount.toLocaleString('uz-UZ')} ${AppState.settings.currency}`;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('uz-UZ', {
        year: 'numeric', month: 'long', day: 'numeric'
    });
}

function formatTime(dateString) {
    return new Date(dateString).toLocaleTimeString('uz-UZ', {
        hour: '2-digit', minute: '2-digit'
    });
}

// ==========================================
// COLLAPSIBLE SIDEBAR
// ==========================================

function initSidebarCollapse() {
    const sidebar = document.querySelector('.sidebar');
    const sidebarHeader = document.querySelector('.sidebar-header');
    if (!sidebar || !sidebarHeader) return;

    if (localStorage.getItem('sidebarCollapsed') === 'true') {
        sidebar.classList.add('collapsed');
        const main = document.querySelector('.main-content');
        if (main) main.classList.add('sidebar-collapsed');
    }

    sidebarHeader.addEventListener('click', () => {
        const isNowCollapsed = sidebar.classList.toggle('collapsed');
        const main = document.querySelector('.main-content');
        if (main) main.classList.toggle('sidebar-collapsed', isNowCollapsed);
        localStorage.setItem('sidebarCollapsed', isNowCollapsed);
    });
}

// ==========================================
// NOTIFICATION PANEL SYSTEM
// ==========================================

function initNotifications() {
    if (!document.getElementById('notifStyles')) {
        const style = document.createElement('style');
        style.id = 'notifStyles';
        style.textContent = `
            #notificationPanel {
                position: fixed;
                width: 360px;
                max-height: 500px;
                background: #1a1a1a;
                border: 1px solid #2a2a2a;
                border-radius: 16px;
                box-shadow: 0 24px 64px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05);
                z-index: 5000;
                display: none;
                flex-direction: column;
                overflow: hidden;
                animation: notifIn 0.18s ease;
            }
            @keyframes notifIn {
                from { opacity:0; transform: translateY(-8px) scale(0.97); }
                to   { opacity:1; transform: translateY(0) scale(1); }
            }
            .notif-panel-head { display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,0.07); }
            .notif-panel-title { font-size:15px;font-weight:700;color:#fff;display:flex;align-items:center;gap:8px; }
            .notif-count-pill { background:#ff5c5c;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;min-width:20px;text-align:center; }
            .notif-count-pill.zero { background:rgba(255,255,255,0.15);color:#a0a0a0; }
            .notif-list { overflow-y:auto;max-height:400px; }
            .notif-list::-webkit-scrollbar { width:4px; }
            .notif-list::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.1);border-radius:2px; }
            .notif-item { display:flex;align-items:flex-start;gap:12px;padding:13px 20px;border-bottom:1px solid rgba(255,255,255,0.04);text-decoration:none;cursor:pointer;transition:background 0.15s; }
            .notif-item:last-child { border-bottom:none; }
            .notif-item:hover { background:rgba(255,255,255,0.05); }
            .notif-item.danger  { border-left:3px solid #ff5c5c; }
            .notif-item.warning { border-left:3px solid #ff9500; }
            .notif-item.info    { border-left:3px solid #4a9eff; }
            .notif-icon { font-size:20px;flex-shrink:0;margin-top:1px; }
            .notif-msg  { font-size:13px;font-weight:600;color:#fff;line-height:1.4;margin-bottom:3px; }
            .notif-sub  { font-size:12px;color:#a0a0a0; }
            .notif-empty { padding:40px 20px;text-align:center;color:#505050;font-size:14px;line-height:1.8; }
            .notif-empty .notif-ok-icon { font-size:36px;margin-bottom:8px;display:block; }
            .notif-panel-foot { padding:12px 20px;border-top:1px solid rgba(255,255,255,0.07);display:flex;gap:8px;justify-content:center; }
            .notif-panel-foot a { font-size:12px;color:#00ff88;font-weight:600;text-decoration:none;padding:6px 14px;background:rgba(0,255,136,0.08);border-radius:8px;transition:background 0.15s; }
            .notif-panel-foot a:hover { background:rgba(0,255,136,0.15); }
        `;
        document.head.appendChild(style);
    }

    if (!document.getElementById('notificationPanel')) {
        const panel = document.createElement('div');
        panel.id = 'notificationPanel';
        panel.innerHTML = `
            <div class="notif-panel-head">
                <span class="notif-panel-title">🔔 Bildirishnomalar <span id="notifCountPill" class="notif-count-pill zero">0</span></span>
            </div>
            <div id="notifList" class="notif-list"></div>
            <div class="notif-panel-foot">
                <a href="customers.html">👥 Mijozlar</a>
                <a href="inventory.html">📦 Ombor</a>
            </div>
        `;
        document.body.appendChild(panel);
    }

    document.querySelectorAll('.header-right').forEach(hr => {
        if (!hr.querySelector('.notification-btn')) {
            const btn = document.createElement('button');
            btn.className = 'notification-btn';
            btn.title = 'Bildirishnomalar';
            btn.innerHTML = '🔔<span class="notification-badge" style="display:none">0</span>';
            const timerBadge = hr.querySelector('.timer-badge');
            if (timerBadge) hr.insertBefore(btn, timerBadge);
            else hr.insertBefore(btn, hr.firstChild);
        }
    });

    document.querySelectorAll('.notification-btn').forEach(btn => {
        btn.addEventListener('click', toggleNotifPanel);
    });

    document.addEventListener('click', (e) => {
        const panel = document.getElementById('notificationPanel');
        if (panel && panel.style.display === 'flex' &&
            !panel.contains(e.target) && !e.target.closest('.notification-btn')) {
            panel.style.display = 'none';
        }
    });

    updateNotifBadge();
}

function getSmartNotifications() {
    const notifs = [];
    const now = new Date();

    AppState.customers.forEach(c => {
        if (!c.subscriptionEnd) return;
        const end = new Date(c.subscriptionEnd);
        const daysLeft = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
        const name = c.fullName || c.firstName || 'Mijoz';

        if (daysLeft < 0) {
            notifs.push({
                type: 'danger', icon: '🔴', msg: `${name} — abonement tugagan`,
                sub: `${Math.abs(daysLeft)} kun oldin tugagan`, link: `customer-detail.html?id=${c.id}`
            });
        } else if (daysLeft === 0) {
            notifs.push({
                type: 'danger', icon: '🚨', msg: `${name} — bugun tugaydi!`,
                sub: 'Abonement yangilash kerak', link: `customer-detail.html?id=${c.id}`
            });
        } else if (daysLeft <= 3) {
            notifs.push({
                type: 'warning', icon: '⚠️', msg: `${name} — abonement tugayapti`,
                sub: `${daysLeft} kun qoldi`, link: `customer-detail.html?id=${c.id}`
            });
        }
    });

    AppState.products.forEach(p => {
        if (p.quantity !== undefined) {
            if (p.quantity === 0) {
                notifs.push({
                    type: 'danger', icon: '📦', msg: `${p.name} — omborda tugagan`,
                    sub: "Mahsulot yo'q, zaxira to'ldiring", link: 'inventory.html'
                });
            } else if (p.quantity <= 5) {
                notifs.push({
                    type: 'warning', icon: '📦', msg: `${p.name} — oz qoldi`,
                    sub: `Qolgan: ${p.quantity} ${p.unit || 'dona'}`, link: 'inventory.html'
                });
            }
        }
    });

    return notifs;
}

function toggleNotifPanel(e) {
    e.stopPropagation();
    const panel = document.getElementById('notificationPanel');
    if (!panel) return;
    if (panel.style.display === 'flex') { panel.style.display = 'none'; return; }
    renderNotifList();
    panel.style.display = 'flex';
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const panelWidth = 360;
    let right = window.innerWidth - rect.right;
    if (right + panelWidth > window.innerWidth - 8) right = 8;
    if (right < 8) right = 8;
    panel.style.top = (rect.bottom + 8) + 'px';
    panel.style.right = right + 'px';
    panel.style.left = 'auto';
}

function renderNotifList() {
    const list = document.getElementById('notifList');
    const pill = document.getElementById('notifCountPill');
    if (!list) return;
    const notifs = getSmartNotifications();
    if (pill) {
        pill.textContent = notifs.length;
        pill.className = 'notif-count-pill' + (notifs.length === 0 ? ' zero' : '');
    }
    if (notifs.length === 0) {
        list.innerHTML = `<div class="notif-empty"><span class="notif-ok-icon">✅</span>Hamma narsa yaxshi!<br>Hozircha bildirishnoma yo'q</div>`;
        return;
    }
    list.innerHTML = notifs.map(n => `
        <a class="notif-item ${n.type}" href="${n.link || '#'}">
            <span class="notif-icon">${n.icon}</span>
            <div><div class="notif-msg">${n.msg}</div><div class="notif-sub">${n.sub}</div></div>
        </a>
    `).join('');
}

function updateNotifBadge() {
    const count = getSmartNotifications().length;
    document.querySelectorAll('.notification-badge').forEach(badge => {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    });
}

// ==========================================
// GYM APP AUTH (API-backed)
// ==========================================

async function gymRequireAuth() {
    const page = window.location.pathname.split('/').pop() || '';
    if (page === 'login.html') return true;
    if (!localStorage.getItem('kivoGymLoggedIn')) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

async function gymLogin(password) {
    if (password === 'admin123') {
        localStorage.setItem('kivoGymLoggedIn', '1');
        return true;
    }
    return false;
}

function gymLogout() {
    localStorage.removeItem('kivoGymLoggedIn');
    localStorage.removeItem('kivoGymKlubId');
    window.location.href = 'login.html';
}

async function gymSetPassword(newPass) {
    // Handled by changePassword() in sozlamalar.js via /api/auth/gym-change-password
    // This is kept for backward compat; directly updates via API
    await fetch('/api/auth/gym-change-password', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: newPass })
    });
}

async function gymGetPassword() {
    // Password is never sent to client; return placeholder
    return '••••••••';
}

function initLogoutButton() {
    const userProfile = document.querySelector('.sidebar-footer .user-profile');
    if (!userProfile || document.getElementById('gymLogoutBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'gymLogoutBtn';
    btn.title = 'Chiqish';
    btn.innerHTML = '🚪';
    btn.style.cssText = `
        background: none; border: none; cursor: pointer;
        font-size: 18px; margin-left: auto; padding: 4px 6px;
        border-radius: 6px; color: #666; transition: all 0.2s;
        flex-shrink: 0;
    `;
    btn.addEventListener('mouseenter', () => { btn.style.color = '#ff4444'; btn.style.background = 'rgba(255,68,68,0.1)'; });
    btn.addEventListener('mouseleave', () => { btn.style.color = '#666'; btn.style.background = 'none'; });
    btn.addEventListener('click', gymLogout);
    userProfile.style.display = 'flex';
    userProfile.style.alignItems = 'center';
    userProfile.appendChild(btn);
}

// ==========================================
// EXPORT FOR GLOBAL ACCESS
// ==========================================

window.KivoGym = {
    state: AppState,
    addCustomer,
    getCustomers,
    updateCustomer,
    deleteCustomer,
    addPlan,
    getPlans,
    updatePlan,
    deletePlan,
    addProduct,
    getProducts,
    updateProduct,
    deleteProduct,
    recordSale,
    getSales,
    checkIn,
    getVisits,
    getStats,
    getSettings,
    updateSettings,
    navigateTo,
    showNotification,
    updateNotifBadge,
    getSmartNotifications,
    gymLogin,
    gymLogout,
    gymSetPassword,
    gymGetPassword,
    bootstrapApp
};

console.log('💪 Kivo Gym API available at window.KivoGym');
