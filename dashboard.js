// ==========================================
// DASHBOARD - JavaScript
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    onAppReady(renderDashboard);
});

function renderDashboard() {
    const stats = window.KivoGym ? window.KivoGym.getStats() : {};
    const customers = window.KivoGym ? window.KivoGym.getCustomers() : [];
    const plans = window.KivoGym ? window.KivoGym.getPlans() : [];
    const sales = window.KivoGym ? window.KivoGym.getSales() : [];

    // Alert banner: hide if plans exist
    const alertBanner = document.querySelector('.alert-banner');
    if (alertBanner && plans.length > 0) {
        alertBanner.style.display = 'none';
    }

    // Update stat cards
    updateStatCard(0, stats.totalCustomers || 0, null, customers.length > 0 ? `${customers.filter(c => isActive(c)).length} faol` : 'Hali mijoz yo\'q');
    updateStatCard(1, formatCurrency(stats.dailyIncome || 0), null, `Bugun ${stats.todaySalesCount || 0} ta operatsiya`);
    updateStatCard(2, stats.activeSubscriptions || 0, null, `${customers.length} ta jami mijozdan`);
    updateStatCard(3, formatCurrency(stats.barSales || 0), null, stats.barSales > 0 ? 'Bugungi bar daromadi' : 'Bugun hali hech kim kelmadi!');

    // Fix action cards
    const actionCards = document.querySelectorAll('.action-card');
    if (actionCards[0]) {
        actionCards[0].setAttribute('onclick', "window.location.href='customers.html'");
    }
    if (actionCards[1]) {
        actionCards[1].setAttribute('onclick', "window.location.href='savdo.html'");
    }

    // Expiring memberships (within 3 days)
    renderExpiringMembers(customers);

    // Recent activity (Last 6 actions: Sales + Visits)
    renderRecentActivity(customers, sales, window.KivoGym ? window.KivoGym.getVisits() : []);

    // Revenue breakdown
    renderRevenueBreakdown(sales, stats);
}

function isActive(customer) {
    if (!customer.subscriptionEnd) return false;
    return new Date(customer.subscriptionEnd) > new Date();
}

function getDaysLeft(customer) {
    if (!customer.subscriptionEnd) return -1;
    const diff = new Date(customer.subscriptionEnd) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function updateStatCard(index, value, trend, footer) {
    const cards = document.querySelectorAll('.stat-card');
    if (!cards[index]) return;
    const valueEl = cards[index].querySelector('.stat-value');
    const footerEl = cards[index].querySelector('.stat-footer');
    const trendEl = cards[index].querySelector('.stat-trend');
    if (valueEl) valueEl.textContent = value;
    if (footerEl && footer) footerEl.innerHTML = footer;
    if (trendEl && trend !== null) trendEl.textContent = trend || '';
}

function renderExpiringMembers(customers) {
    const container = document.querySelector('.activity-grid .activity-section:first-child');
    if (!container) return;

    const expiring = customers.filter(c => {
        const days = getDaysLeft(c);
        return days >= 0 && days <= 3;
    }).sort((a, b) => getDaysLeft(a) - getDaysLeft(b));

    const body = container.querySelector('.empty-state') || container.querySelector('.expiring-list');

    if (expiring.length === 0) {
        const emptyEl = container.querySelector('.empty-state');
        if (emptyEl) {
            emptyEl.innerHTML = '<div class="empty-icon">✅</div><p>Yaqin kunlarda tugaydigan abonementlar yo\'q</p>';
        }
        return;
    }

    const list = document.createElement('div');
    list.className = 'expiring-list';
    list.innerHTML = expiring.map(c => {
        const days = getDaysLeft(c);
        const color = days === 0 ? 'var(--color-error)' : days <= 1 ? 'var(--color-warning)' : 'var(--color-accent-orange)';
        return `
            <div class="expiring-item" onclick="window.location.href='customer-detail.html?id=${c.id}'" style="cursor:pointer">
                <div class="expiring-avatar">${(c.firstName || '?')[0].toUpperCase()}</div>
                <div class="expiring-info">
                    <div class="expiring-name">${c.firstName} ${c.familyName || ''}</div>
                    <div class="expiring-plan" style="font-size:12px;color:var(--color-text-secondary)">${c.planName || '—'}</div>
                </div>
                <div class="expiring-days" style="color:${color};font-weight:800;font-size:13px">
                    ${days === 0 ? 'Bugun tugaydi!' : `${days} kun qoldi`}
                </div>
            </div>
        `;
    }).join('');

    const emptyEl = container.querySelector('.empty-state');
    if (emptyEl) emptyEl.replaceWith(list);
    else container.appendChild(list);
}

function renderRecentActivity(customers, sales, visits) {
    const container = document.querySelector('.activity-grid .activity-section:last-child');
    if (!container) return;

    const today = new Date().toDateString();
    const allActivity = [
        ...sales.map(s => ({ ...s, activityType: 'sale' })),
        ...visits.map(v => ({ ...v, activityType: 'visit', amount: 0 })) // visits have no amount
    ];

    const todayActivity = allActivity
        .filter(a => {
            const d = new Date(a.timestamp || a.date || a.createdAt);
            return !isNaN(d.getTime()) && d.toDateString() === today;
        })
        .sort((a, b) => new Date(b.timestamp || b.date || b.createdAt) - new Date(a.timestamp || a.date || a.createdAt))
        .slice(0, 6);

    if (todayActivity.length === 0) {
        const emptyEl = container.querySelector('.empty-state');
        if (emptyEl) emptyEl.innerHTML = '<div class="empty-icon">🔄</div><p>Bugun hali hech kim kelmadi!</p>';
        return;
    }

    const list = document.createElement('div');
    list.className = 'activity-feed';

    const typeIcon = { subscription: '🎫', Abonement: '🎫', abonement: '🎫', bar: '🍹', product: '📦', visit: '📥' };
    const typeLabel = { subscription: 'Abonement', Abonement: 'Abonement', abonement: 'Abonement', bar: 'Bar savdosi', product: 'Mahsulot', visit: 'Tashrif' };

    list.innerHTML = todayActivity.map(act => {
        const time = new Date(act.timestamp || act.date || act.createdAt).toLocaleTimeString('uz-UZ', {
            timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hour12: false
        });
        const icon = typeIcon[act.type] || '💰';
        const label = typeLabel[act.type] || 'To\'lov';
        const amountDisplay = act.activityType === 'visit'
            ? '<span style="color:var(--color-success); font-size:11px">KELDI</span>'
            : `<span style="color:var(--color-primary);font-weight:700">${formatCurrency(act.amount || 0)}</span>`;

        return `
            <div class="feed-item">
                <div class="feed-icon">${icon}</div>
                <div class="feed-info">
                    <div class="feed-label" title="${act.customerName || ''}">${label} - ${act.customerName || ''}</div>
                    <div class="feed-time" style="font-size:12px;color:var(--color-text-secondary)">${time}</div>
                </div>
                <div class="feed-amount">${amountDisplay}</div>
            </div>
        `;
    }).join('');

    const emptyEl = container.querySelector('.empty-state');
    if (emptyEl) emptyEl.replaceWith(list);
    else container.appendChild(list);
}

function renderRevenueBreakdown(sales, stats) {
    const container = document.querySelector('.activity-section.mt-lg');
    if (!container) return;

    const today = new Date().toDateString();
    const todaySales = sales.filter(s => {
        const d = new Date(s.timestamp || s.date || s.createdAt);
        return !isNaN(d.getTime()) && d.toDateString() === today;
    });
    const total = todaySales.reduce((s, x) => s + (x.amount || 0), 0);
    const subTotal = todaySales.filter(s => s.type === 'subscription' || s.type === 'Abonement' || s.type === 'abonement').reduce((s, x) => s + (x.amount || 0), 0);
    const barTotal = todaySales.filter(s => s.type === 'bar').reduce((s, x) => s + (x.amount || 0), 0);

    if (total === 0) {
        const emptyEl = container.querySelector('.empty-state');
        if (emptyEl) emptyEl.innerHTML = '<div class="empty-icon">📊</div><p>Bugun hali daromad yo\'q</p>';
        return;
    }

    const breakdown = document.createElement('div');
    breakdown.className = 'revenue-breakdown-dash';
    const subPct = total > 0 ? Math.round((subTotal / total) * 100) : 0;
    const barPct = total > 0 ? Math.round((barTotal / total) * 100) : 0;

    breakdown.innerHTML = `
        <div class="breakdown-row">
            <span style="color:var(--color-text-secondary);font-size:13px">🎫 Abonementlar</span>
            <div style="flex:1;height:8px;background:rgba(255,255,255,0.05);border-radius:4px;margin:0 12px;overflow:hidden">
                <div style="height:100%;width:${subPct}%;background:var(--color-primary);border-radius:4px;transition:width 1s"></div>
            </div>
            <span style="font-weight:700;color:var(--color-primary);font-size:13px">${formatCurrency(subTotal)}</span>
        </div>
        <div class="breakdown-row" style="margin-top:12px">
            <span style="color:var(--color-text-secondary);font-size:13px">🍹 Bar savdosi</span>
            <div style="flex:1;height:8px;background:rgba(255,255,255,0.05);border-radius:4px;margin:0 12px;overflow:hidden">
                <div style="height:100%;width:${barPct}%;background:var(--color-accent-orange);border-radius:4px;transition:width 1s"></div>
            </div>
            <span style="font-weight:700;color:var(--color-accent-orange);font-size:13px">${formatCurrency(barTotal)}</span>
        </div>
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);display:flex;justify-content:space-between;align-items:center">
            <span style="color:var(--color-text-secondary);font-size:13px">Jami bugungi daromad</span>
            <span style="font-size:20px;font-weight:800;color:var(--color-primary)">${formatCurrency(total)}</span>
        </div>
    `;

    const emptyEl = container.querySelector('.empty-state');
    if (emptyEl) emptyEl.replaceWith(breakdown);
    else container.appendChild(breakdown);
}

function formatCurrency(amount) {
    return `${(amount || 0).toLocaleString('uz-UZ')} UZS`;
}

function pad(n) { return String(n).padStart(2, '0'); }
