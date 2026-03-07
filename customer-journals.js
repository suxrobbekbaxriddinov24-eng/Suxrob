// ==========================================
// CUSTOMER JOURNALS PAGE - JavaScript
// ==========================================

let customerId = null;
let currentCustomer = null;
let allActivities = [];
let currentFilter = 'all';

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    customerId = params.get('id');

    startTimer();
    loadCustomer();
    loadJournals();
});

// ==========================================
// LOAD CUSTOMER
// ==========================================

function loadCustomer() {
    if (!customerId || !window.KivoGym) return;

    const customers = window.KivoGym.getCustomers();
    currentCustomer = customers.find(c => String(c.id) === String(customerId));

    if (!currentCustomer) return;

    // Page title
    const name = (currentCustomer.firstName || '') + ' ' + (currentCustomer.familyName || currentCustomer.lastName || '');
    document.getElementById('pageTitle').textContent = name.trim() + ': Faoliyat jurnali';

    // Mini card avatar (initials)
    const initials = getInitials(name);
    document.getElementById('miniAvatar').textContent = initials;

    // Mini card name
    document.getElementById('miniName').textContent = name.trim() || '—';

    // Mini card ID
    document.getElementById('miniId').textContent = 'ID: #' + currentCustomer.id;

    // Mini card plan
    const planName = getPlanName(currentCustomer);
    document.getElementById('miniPlan').textContent = 'Tarif: ' + planName;

    // Status badge
    const statusEl = document.getElementById('miniStatus');
    const status = getCustomerStatus(currentCustomer);
    statusEl.textContent = status.label;
    statusEl.className = 'mini-card-status status-' + status.type;
}

// ==========================================
// LOAD JOURNALS
// ==========================================

function loadJournals() {
    if (!window.KivoGym) return;

    const activities = [];

    // Get all sales and filter by customerId
    const sales = window.KivoGym.getSales ? window.KivoGym.getSales() : [];

    sales.forEach(sale => {
        if (String(sale.customerId) !== String(customerId)) return;

        const type = sale.type === 'bar' ? 'bar' : 'payment';
        activities.push({
            id: sale.id || Math.random(),
            date: sale.date || sale.createdAt || new Date().toISOString(),
            type: type,
            details: type === 'bar'
                ? (sale.productName || sale.items?.map(i => i.name).join(', ') || 'Bar xaridi')
                : (sale.planName || sale.description || 'Abonement to\'lovi'),
            amount: sale.amount || sale.total || 0,
            administrator: sale.administrator || 'Avtomatik',
            administratorRole: sale.administratorRole || ''
        });
    });

    // Add synthetic check-in from customer.lastVisit if it exists
    if (currentCustomer && currentCustomer.lastVisit) {
        activities.push({
            id: 'checkin-last',
            date: currentCustomer.lastVisit,
            type: 'checkin',
            details: 'Kirish qayd etildi',
            amount: null
        });
    }

    // Sort by date descending
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    allActivities = activities;

    updateStats(activities);
    renderActivities(activities);
}

// ==========================================
// RENDER ACTIVITIES
// ==========================================

function renderActivities(activities) {
    const tbody = document.getElementById('activityTableBody');
    const emptyState = document.getElementById('emptyState');

    if (!activities || activities.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'flex';
        return;
    }

    emptyState.style.display = 'none';

    const rows = activities.map(activity => {
        const typeInfo = getTypeInfo(activity.type);
        const amountText = activity.amount !== null && activity.amount !== undefined
            ? formatCurrency(activity.amount)
            : 'Tashrif';

        // Get administrator info
        const adminName = activity.administrator || 'Avtomatik';
        const adminRole = activity.administratorRole || '';

        return `<tr>
            <td class="td-date">
                <div class="date-main">${formatDate(activity.date)}</div>
                <div class="date-time">${formatTime(activity.date)}</div>
            </td>
            <td>
                <span class="type-badge type-badge--${activity.type}">
                    <span class="activity-icon">${typeInfo.icon}</span>
                    ${typeInfo.label}
                </span>
            </td>
            <td class="td-details">${escapeHtml(activity.details)}</td>
            <td class="td-admin">
                <div style="font-weight:600;font-size:13px;color:#1e293b;">${escapeHtml(adminName)}</div>
                ${adminRole ? `<div style="font-size:11px;color:#94a3b8;margin-top:2px;">${escapeHtml(adminRole)}</div>` : ''}
            </td>
            <td class="td-amount ${activity.type === 'checkin' ? 'amount-muted' : 'amount-value'}">${amountText}</td>
        </tr>`;
    });

    tbody.innerHTML = rows.join('');
}

// ==========================================
// FILTER
// ==========================================

function setFilter(type) {
    currentFilter = type;

    // Update tab buttons
    document.querySelectorAll('.journal-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === type);
    });

    // Filter activities
    const filtered = type === 'all'
        ? allActivities
        : allActivities.filter(a => a.type === type);

    renderActivities(filtered);
}

// ==========================================
// UPDATE STATS
// ==========================================

function updateStats(activities) {
    const visits = activities.filter(a => a.type === 'checkin').length;
    const paymentTotal = activities
        .filter(a => a.type === 'payment')
        .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const barTotal = activities
        .filter(a => a.type === 'bar')
        .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    // Last visit: most recent checkin or lastVisit on customer
    let lastVisitText = '—';
    const lastCheckin = activities.find(a => a.type === 'checkin');
    if (lastCheckin) {
        lastVisitText = formatDate(lastCheckin.date);
    } else if (currentCustomer && currentCustomer.lastVisit) {
        lastVisitText = formatDate(currentCustomer.lastVisit);
    }

    document.getElementById('statVisits').textContent = visits + ' ta';
    document.getElementById('statPayments').textContent = formatCurrency(paymentTotal);
    document.getElementById('statBar').textContent = formatCurrency(barTotal);
    document.getElementById('statLastVisit').textContent = lastVisitText;
}

// ==========================================
// EXPORT PDF
// ==========================================

function exportPDF() {
    if (window.KivoGym && window.KivoGym.showNotification) {
        window.KivoGym.showNotification('PDF hisobot tayyorlanmoqda...', 'info');
    }
    setTimeout(() => {
        window.print();
    }, 300);
}

// ==========================================
// NAVIGATION
// ==========================================

function goBack() {
    if (customerId) {
        window.location.href = 'customer-detail.html?id=' + customerId;
    } else {
        window.location.href = 'customers.html';
    }
}

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.toggle('collapsed');
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getTypeInfo(type) {
    const map = {
        payment:  { icon: '🎫', label: "Abonement to'lovi" },
        bar:      { icon: '🍹', label: 'Bar xaridi' },
        checkin:  { icon: '🚪', label: 'Kirish' }
    };
    return map[type] || { icon: '📋', label: type };
}

function getInitials(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0] ? parts[0][0].toUpperCase() : '?';
}

function getPlanName(customer) {
    if (!customer) return '—';
    if (customer.planName) return customer.planName;
    if (customer.plan) {
        if (typeof customer.plan === 'string') return customer.plan;
        if (customer.plan.name) return customer.plan.name;
    }
    if (window.KivoGym && window.KivoGym.getPlans && customer.planId) {
        const plans = window.KivoGym.getPlans();
        const found = plans.find(p => String(p.id) === String(customer.planId));
        if (found) return found.name;
    }
    return '—';
}

function getCustomerStatus(customer) {
    if (!customer) return { label: '—', type: 'unknown' };

    const status = (customer.status || '').toLowerCase();

    if (status === 'active' || status === 'faol') {
        return { label: 'Faol', type: 'active' };
    }
    if (status === 'expired' || status === 'faol emas') {
        return { label: 'Muddati tugagan', type: 'expired' };
    }
    if (status === 'frozen') {
        return { label: 'Muzlatilgan', type: 'frozen' };
    }

    // Infer from expiry date
    if (customer.endDate || customer.expiryDate) {
        const expiry = new Date(customer.endDate || customer.expiryDate);
        if (expiry > new Date()) return { label: 'Faol', type: 'active' };
        return { label: 'Muddati tugagan', type: 'expired' };
    }

    return { label: 'Noaniq', type: 'unknown' };
}

function formatCurrency(amount) {
    if (!amount && amount !== 0) return '—';
    return Number(amount).toLocaleString('uz-UZ') + ' UZS';
}

function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d)) return '';
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function pad(n) {
    return String(n).padStart(2, '0');
}

function escapeHtml(str) {
    if (!str) return '—';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ==========================================
// TIMER
// ==========================================

function startTimer() {
    function tick() {
        const el = document.getElementById('timer');
        if (el) el.textContent = new Date().toLocaleTimeString('uz-UZ', {
            timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
    }
    tick();
    setInterval(tick, 1000);
}
