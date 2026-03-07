// ==========================================
// FINANCE PAGE - JavaScript
// ==========================================

let currentPeriod = 'today';
let allSales = [];
let txPage = 1;
let txPageSize = 10;

document.addEventListener('DOMContentLoaded', () => {
    startTimer();
    onAppReady(() => {
        // Load persisted page size
        if (window.KivoGym) {
            const s = window.KivoGym.getSettings();
            if (s.uiPerfs && s.uiPerfs.moliyaRowsPerPage) {
                txPageSize = s.uiPerfs.moliyaRowsPerPage;
            } else if (s.uiPerfs) {
                s.uiPerfs.moliyaRowsPerPage = txPageSize;
            }
        }
        loadFinanceData();
    });
});

function setPeriod(period) {
    currentPeriod = period;
    document.querySelectorAll('.date-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[onclick="setPeriod('${period}')"]`).classList.add('active');
    loadFinanceData();
}

function loadFinanceData() {
    allSales = window.KivoGym ? window.KivoGym.getSales() : [];
    const filtered = filterByPeriod(allSales);

    updateStats(filtered);
    updateBreakdown(filtered);
    updateTopCustomers(filtered);
    renderTransactions(filtered);
}

function filterByPeriod(sales) {
    const now = new Date();
    return sales.filter(sale => {
        const d = new Date(sale.timestamp || sale.date || sale.createdAt);
        if (isNaN(d.getTime())) return false;

        if (currentPeriod === 'today') {
            return d.toDateString() === now.toDateString();
        } else if (currentPeriod === 'week') {
            const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
            return d >= weekAgo;
        } else if (currentPeriod === 'month') {
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        } else {
            return d.getFullYear() === now.getFullYear();
        }
    });
}

function calculateProfit(sale, products) {
    if (sale.type === 'subscription' || sale.type === 'Abonement' || sale.type === 'abonement') return sale.amount || 0;
    if (sale.type === 'bar') {
        const p = products.find(prod => String(prod.id) === String(sale.productId));
        const buyPrice = p ? (parseFloat(p.purchasePrice) || 0) : 0;
        const qty = parseFloat(sale.qty) || 1;
        // Jami daromad = Sotishdan tushgan pul - (Olingan narx * sum)
        const profit = (sale.amount || 0) - (buyPrice * qty);
        return profit;
    }
    return sale.amount || 0;
}

function updateStats(sales) {
    const products = window.KivoGym ? window.KivoGym.getProducts() : [];

    const subSales = sales.filter(s => s.type === 'subscription' || s.type === 'Abonement' || s.type === 'abonement');
    const barSales = sales.filter(s => s.type === 'bar');

    const subTotal = subSales.reduce((s, x) => s + calculateProfit(x, products), 0);
    const barTotal = barSales.reduce((s, x) => s + calculateProfit(x, products), 0);
    const total = subTotal + barTotal;

    document.getElementById('totalRevenue').textContent = formatCurrency(total);
    document.getElementById('subscriptionRevenue').textContent = formatCurrency(subTotal);
    document.getElementById('subscriptionCount').textContent = `${subSales.length} ta to'lov`;
    document.getElementById('barRevenue').textContent = formatCurrency(barTotal);
    document.getElementById('barCount').textContent = `${barSales.length} ta sotuv`;
    document.getElementById('totalTransactions').textContent = sales.length;
    document.getElementById('avgTransaction').textContent = `O'rtacha: ${formatCurrency(sales.length ? Math.round(total / sales.length) : 0)}`;
}

function updateBreakdown(sales) {
    const products = window.KivoGym ? window.KivoGym.getProducts() : [];

    const subTotal = sales.filter(s => s.type === 'subscription' || s.type === 'Abonement' || s.type === 'abonement').reduce((s, x) => s + calculateProfit(x, products), 0);
    const barTotal = sales.filter(s => s.type === 'bar').reduce((s, x) => s + calculateProfit(x, products), 0);
    const total = subTotal + barTotal;

    const subPct = total > 0 ? Math.round((subTotal / total) * 100) : 0;
    const barPct = total > 0 ? Math.round((barTotal / total) * 100) : 0;

    document.getElementById('subBar').style.width = subPct + '%';
    document.getElementById('barBar').style.width = barPct + '%';
    document.getElementById('subPct').textContent = subPct + '%';
    document.getElementById('barPct').textContent = barPct + '%';
}

function updateTopCustomers(sales) {
    const customers = window.KivoGym ? window.KivoGym.getCustomers() : [];
    const container = document.getElementById('topCustomersList');

    // Aggregate by customer
    const customerTotals = {};
    sales.forEach(sale => {
        if (sale.customerId) {
            if (!customerTotals[sale.customerId]) {
                customerTotals[sale.customerId] = { total: 0, count: 0 };
            }
            customerTotals[sale.customerId].total += (sale.amount || 0);
            customerTotals[sale.customerId].count++;
        }
    });

    const sorted = Object.entries(customerTotals)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 5);

    if (sorted.length === 0) {
        // Show top customers by subscription amount
        const topBySubscription = customers
            .filter(c => c.amountPaid)
            .sort((a, b) => (b.amountPaid || 0) - (a.amountPaid || 0))
            .slice(0, 5);

        if (topBySubscription.length === 0) {
            container.innerHTML = '<div class="empty-state-small">Ma\'lumot yo\'q</div>';
            return;
        }

        container.innerHTML = topBySubscription.map((c, i) => `
            <div class="top-customer-item">
                <span class="tc-rank">#${i + 1}</span>
                <div class="tc-avatar">${(c.firstName || '?')[0].toUpperCase()}</div>
                <div class="tc-info">
                    <div class="tc-name">${c.firstName} ${c.familyName || ''}</div>
                    <div class="tc-count">${c.planName || '—'}</div>
                </div>
                <div class="tc-amount">${formatCurrency(c.amountPaid || 0)}</div>
            </div>
        `).join('');
        return;
    }

    container.innerHTML = sorted.map(([cid, data], i) => {
        const customer = customers.find(c => c.id == cid);
        const name = customer ? `${customer.firstName} ${customer.familyName || ''}` : 'Noma\'lum';
        return `
            <div class="top-customer-item">
                <span class="tc-rank">#${i + 1}</span>
                <div class="tc-avatar">${name[0].toUpperCase()}</div>
                <div class="tc-info">
                    <div class="tc-name">${name}</div>
                    <div class="tc-count">${data.count} ta operatsiya</div>
                </div>
                <div class="tc-amount">${formatCurrency(data.total)}</div>
            </div>
        `;
    }).join('');
}

function renderTransactions(sales, alreadySorted = false) {
    const tbody = document.getElementById('transactionsBody');
    const sorted = alreadySorted ? sales : [...sales].sort((a, b) => new Date(b.timestamp || b.date || b.createdAt) - new Date(a.timestamp || a.date || a.createdAt));

    if (sorted.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Hozircha operatsiyalar yo\'q</td></tr>';
        return;
    }

    const methodLabels = { cash: '💵 Naqd', card: '💳 Karta', click: '📱 Click/Payme', uzcard: '💳 Uzcard', humo: '💳 Humo' };
    const typeLabels = { subscription: 'Abonement', Abonement: 'Abonement', abonement: 'Abonement', bar: 'Bar savdosi', product: 'Mahsulot' };

    tbody.innerHTML = sorted.map(sale => {
        const d = new Date(sale.timestamp || sale.date || sale.createdAt);
        const dateStr = d.toLocaleDateString('uz-UZ') + ' ' + d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
        const type = sale.type || 'subscription';
        // Normalize for CSS class badge
        const badgeClass = (type === 'Abonement' || type === 'abonement') ? 'subscription' : type;
        const method = methodLabels[sale.paymentMethod] || sale.paymentMethod || '—';
        return `
            <tr>
                <td style="color:var(--color-text-secondary);font-size:13px">${dateStr}</td>
                <td><span class="type-badge ${badgeClass}">${typeLabels[type] || type}</span></td>
                <td><span class="method-badge">${method}</span></td>
                <td class="tx-amount">${formatCurrency(sale.amount || 0)}</td>
                <td><span style="color:var(--color-primary);font-size:12px">✓ Tasdiqlangan</span></td>
            </tr>
        `;
    }).join('');
}

function filterTransactions() {
    const search = document.getElementById('txSearch').value.toLowerCase();
    const typeFilter = document.getElementById('txTypeFilter').value;
    const limitSelect = document.getElementById('txLimitFilter');

    // Update page size if limit filter exists
    if (limitSelect) {
        const val = limitSelect.value;
        if (val === 'all') txPageSize = 999999;
        else txPageSize = parseInt(val);

        // Persist setting
        if (window.KivoGym) {
            window.KivoGym.updateSettings({
                uiPerfs: { ...window.KivoGym.getSettings().uiPerfs, moliyaRowsPerPage: txPageSize }
            });
        }
    }

    let filtered = filterByPeriod(allSales).filter(sale => {
        const matchType = typeFilter === 'all' || sale.type === typeFilter ||
            (typeFilter === 'subscription' && (sale.type === 'Abonement' || sale.type === 'abonement'));
        const searchStr = [(sale.type || ''), (sale.paymentMethod || ''), (sale.productName || '')].join(' ').toLowerCase();
        const matchSearch = !search || searchStr.includes(search);
        return matchType && matchSearch;
    });

    // Sort newest first
    filtered = filtered.sort((a, b) => new Date(b.timestamp || b.date || b.createdAt) - new Date(a.timestamp || a.date || a.createdAt));

    // Pagination
    const totalCount = filtered.length;
    const startIndex = (txPage - 1) * txPageSize;
    const paginated = filtered.slice(startIndex, startIndex + txPageSize);

    renderTransactions(paginated, true);
    renderPagination(totalCount);
}

function renderPagination(totalCount) {
    const container = document.getElementById('txPagination');
    if (!container) return;

    const totalPages = Math.ceil(totalCount / txPageSize);
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `
        <button class="pg-btn" ${txPage === 1 ? 'disabled' : ''} onclick="changeTxPage(${txPage - 1})">←</button>
    `;

    // Show current page and neighbors
    const start = Math.max(1, txPage - 1);
    const end = Math.min(totalPages, txPage + 1);

    if (start > 1) html += `<button class="pg-btn" onclick="changeTxPage(1)">1</button>${start > 2 ? '...' : ''}`;

    for (let i = start; i <= end; i++) {
        html += `<button class="pg-btn ${i === txPage ? 'active' : ''}" onclick="changeTxPage(${i})">${i}</button>`;
    }

    if (end < totalPages) html += `${end < totalPages - 1 ? '...' : ''}<button class="pg-btn" onclick="changeTxPage(${totalPages})">${totalPages}</button>`;

    html += `
        <button class="pg-btn" ${txPage === totalPages ? 'disabled' : ''} onclick="changeTxPage(${txPage + 1})">→</button>
    `;

    container.innerHTML = html;
}

function changeTxPage(newPage) {
    txPage = newPage;
    filterTransactions();
    // Scroll to table header
    const table = document.querySelector('.transactions-card');
    if (table) table.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function exportReport() {
    showNotification('PDF hisobot yuklab olish tez orada qo\'shiladi!', 'info');
}

function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('open');
}

function startTimer() {
    function update() {
        const t = document.getElementById('timer');
        if (t) t.textContent = new Date().toLocaleTimeString('uz-UZ', {
            timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
    }
    update();
    setInterval(update, 1000);
}

function pad(n) { return String(n).padStart(2, '0'); }

function formatCurrency(amount) {
    return `${(amount || 0).toLocaleString('uz-UZ')} UZS`;
}

function showNotification(message, type = 'info') {
    if (window.KivoGym) { window.KivoGym.showNotification(message, type); return; }
    alert(message);
}
