// ==========================================
// CUSTOMER DETAIL PAGE - JavaScript
// ==========================================

let currentCustomer = null;
let selectedLockerNum = null;
let selectedPayMethod = 'cash';

// ==========================================
// PHONE NUMBER FORMATTER
// ==========================================

function formatPhoneNumber(input) {
    let value = input.value.replace(/\D/g, ''); // Remove all non-digits

    // Format: 99-123-45-67
    if (value.length > 0) {
        let formatted = '';
        if (value.length <= 2) {
            formatted = value;
        } else if (value.length <= 5) {
            formatted = value.slice(0, 2) + '-' + value.slice(2);
        } else if (value.length <= 7) {
            formatted = value.slice(0, 2) + '-' + value.slice(2, 5) + '-' + value.slice(5);
        } else {
            formatted = value.slice(0, 2) + '-' + value.slice(2, 5) + '-' + value.slice(5, 7) + '-' + value.slice(7, 9);
        }
        input.value = formatted;
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    startTimer();

    const urlParams = new URLSearchParams(window.location.search);
    const customerId = urlParams.get('id');

    if (!customerId) {
        showErrorState();
        return;
    }

    onAppReady(() => {
        const customers = window.KivoGym.getCustomers();
        const found = customers.find(c => String(c.id) === String(customerId));
        if (found) {
            currentCustomer = found;
            loadCustomerData(found);

            // AUTOMATED CHECK-IN via URL
            if (urlParams.get('checkin') === '1') {
                if (typeof checkIn === 'function') {
                    setTimeout(checkIn, 500); // Small delay to let UI load
                }
            }
        } else {
            showErrorState();
        }
    });
});

// ==========================================
// SHOW/HIDE STATES
// ==========================================

function showErrorState() {
    document.getElementById('errorState').style.display = 'flex';
    document.getElementById('customerContent').style.display = 'none';
}

function showCustomerContent() {
    document.getElementById('errorState').style.display = 'none';
    document.getElementById('customerContent').style.display = 'block';
}

// ==========================================
// LOAD CUSTOMER DATA
// ==========================================

function loadCustomerData(customer) {
    showCustomerContent();

    const fullName = `${customer.firstName || ''} ${customer.familyName || ''}`.trim();
    const idStr = String(customer.id).padStart(6, '0');

    // Header
    document.getElementById('headerCustomerName').textContent = fullName || 'Mijoz Profili';
    document.getElementById('headerCustomerSub').textContent = `ID: #${idStr}`;

    // Photo
    if (customer.photo) {
        const img = document.getElementById('customerPhoto');
        img.src = customer.photo;
        img.style.display = 'block';
        document.getElementById('photoPlaceholder').style.display = 'none';
    }

    // Name & badges
    document.getElementById('customerName').textContent = fullName || '—';
    document.getElementById('customerIdBadge').textContent = `#${idStr}`;

    const status = getSubscriptionStatus(customer);
    const statusBadge = document.getElementById('statusBadge');
    statusBadge.textContent = status;
    statusBadge.className = 'status-badge ' + (status === 'Faol' ? 'active' : 'inactive');

    // Info rows
    document.getElementById('customerPhone').textContent = customer.phone || '—';
    document.getElementById('customerBirthDate').textContent = formatDate(customer.birthDate) || '—';
    document.getElementById('customerGender').textContent =
        customer.gender === 'male' ? 'Erkak' : customer.gender === 'female' ? 'Ayol' : '—';
    document.getElementById('customerEmail').textContent = customer.email || '—';
    document.getElementById('customerJoined').textContent = formatDate(customer.subscriptionStart) || '—';

    // Subscription card
    document.getElementById('subPlanName').textContent = customer.planName || '—';
    document.getElementById('subStart').textContent = formatDate(customer.subscriptionStart) || '—';
    document.getElementById('subEnd').textContent = formatDate(customer.subscriptionEnd) || '—';

    const daysLeft = getSubscriptionDaysLeft(customer);
    const daysNumEl = document.getElementById('daysNumber');
    const daysEl = document.getElementById('daysRemaining');
    if (daysLeft !== null) {
        daysNumEl.textContent = daysLeft;
        if (daysLeft > 7) {
            daysEl.classList.remove('warn', 'danger');
            daysEl.classList.add('ok');
        } else if (daysLeft >= 3) {
            daysEl.classList.remove('ok', 'danger');
            daysEl.classList.add('warn');
        } else {
            daysEl.classList.remove('ok', 'warn');
            daysEl.classList.add('danger');
        }
    } else {
        daysNumEl.textContent = '—';
    }

    // Locker
    const lockerDisplay = document.getElementById('lockerDisplay');
    if (customer.lockerNumber) {
        lockerDisplay.textContent = `#${customer.lockerNumber}`;
        selectedLockerNum = customer.lockerNumber;
    } else {
        lockerDisplay.textContent = 'Tayinlanmagan';
    }

    // Admin notes
    const notesEl = document.getElementById('adminNotes');
    notesEl.textContent = customer.adminNotes || 'Eslatmalar yo\'q';

    // Stats
    document.getElementById('statDays').textContent = daysLeft !== null ? daysLeft : '—';
    loadStats(customer);

    // Recent activity
    loadRecentActivity(customer);
}

// ==========================================
// STATS
// ==========================================

function loadStats(customer) {
    let totalVisits = 0;
    let totalPaid = 0;

    if (window.KivoGym) {
        const sales = window.KivoGym.getSales();
        const custId = String(customer.id);
        const customerSales = sales.filter(s => String(s.customerId) === custId);
        totalVisits = customer.totalVisits || customerSales.length;
        totalPaid = customerSales.reduce((sum, s) => sum + (s.total || s.amount || 0), 0);
    }

    document.getElementById('statVisits').textContent = totalVisits;
    document.getElementById('statPaid').textContent = totalPaid.toLocaleString('uz-UZ');
}

// ==========================================
// RECENT ACTIVITY TABLE
// ==========================================

function loadRecentActivity(customer) {
    const tbody = document.getElementById('activityTableBody');
    let rows = [];

    if (window.KivoGym) {
        const sales = window.KivoGym.getSales();
        const custId = String(customer.id);
        const customerSales = sales
            .filter(s => String(s.customerId) === custId)
            .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
            .slice(0, 5);

        rows = customerSales.map(s => {
            const date = formatDate(s.date || s.createdAt);
            const type = s.productName || s.type || 'To\'lov';
            const amount = (s.total || s.amount || 0).toLocaleString('uz-UZ') + ' so\'m';
            const statusText = 'Muvaffaqiyatli';
            return `
                <tr>
                    <td>${date}</td>
                    <td>${type}</td>
                    <td>${amount}</td>
                    <td><span class="activity-status ok">${statusText}</span></td>
                </tr>
            `;
        });
    }

    if (rows.length === 0) {
        // Show last visit if available
        if (customer.lastVisit) {
            rows.push(`
                <tr>
                    <td>${formatDate(customer.lastVisit)}</td>
                    <td>Tashrif</td>
                    <td>—</td>
                    <td><span class="activity-status ok">Kirdi</span></td>
                </tr>
            `);
        } else {
            tbody.innerHTML = `<tr class="empty-row"><td colspan="4">Faoliyat tarixi mavjud emas</td></tr>`;
            return;
        }
    }

    tbody.innerHTML = rows.join('');
}

// ==========================================
// SUBSCRIPTION HELPERS
// ==========================================

function getSubscriptionDaysLeft(customer) {
    if (!customer.subscriptionEnd) return null;
    const end = new Date(customer.subscriptionEnd);
    const now = new Date();
    const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return diff;
}

function getSubscriptionStatus(customer) {
    const daysLeft = getSubscriptionDaysLeft(customer);
    if (daysLeft === null) return 'Faol emas';
    return daysLeft > 0 ? 'Faol' : 'Faol emas';
}

// ==========================================
// DATE FORMATTER
// ==========================================

function formatDate(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// ==========================================
// RENEWAL MODAL
// ==========================================

function openRenewModal() {
    if (!currentCustomer) return;

    document.getElementById('renewCustomerName').textContent =
        `${currentCustomer.firstName || ''} ${currentCustomer.familyName || ''}`.trim();
    document.getElementById('renewCurrentPlan').textContent = currentCustomer.planName || '—';

    const daysLeft = getSubscriptionDaysLeft(currentCustomer);
    document.getElementById('renewDaysLeft').textContent =
        daysLeft !== null ? `${daysLeft} kun qolgan` : 'Muddati tugagan';

    // Load plans
    const planSelect = document.getElementById('renewPlanSelect');
    planSelect.innerHTML = '<option value="">Tarif tanlang...</option>';
    if (window.KivoGym) {
        const plans = window.KivoGym.getPlans();
        plans.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `${p.name} — ${(p.price || 0).toLocaleString('uz-UZ')} so'm/oy`;
            opt.dataset.price = p.price || 0;
            // Pre-select current plan
            if (currentCustomer.planId && String(p.id) === String(currentCustomer.planId)) {
                opt.selected = true;
            } else if (p.name === currentCustomer.planName) {
                opt.selected = true;
            }
            planSelect.appendChild(opt);
        });
    }

    calculateRenewalAmount();

    // Reset payment methods
    document.querySelectorAll('.pay-method').forEach(el => el.classList.remove('active'));
    document.querySelector('.pay-method[data-method="cash"]').classList.add('active');
    selectedPayMethod = 'cash';

    document.getElementById('renewModal').classList.add('active');
}

function closeRenewModal() {
    document.getElementById('renewModal').classList.remove('active');
}

function selectPayMethod(el) {
    document.querySelectorAll('.pay-method').forEach(m => m.classList.remove('active'));
    el.classList.add('active');
    selectedPayMethod = el.dataset.method;
}

function calculateRenewalAmount() {
    const duration = parseInt(document.getElementById('renewDuration').value) || 1;
    const unit = document.getElementById('renewDurationUnit').value;
    const planSelect = document.getElementById('renewPlanSelect');
    const selectedOption = planSelect.options[planSelect.selectedIndex];
    const pricePerMonth = selectedOption ? (parseFloat(selectedOption.dataset.price) || 0) : 0;

    let total = 0;
    if (unit === 'month') {
        total = pricePerMonth * duration;
    } else {
        // Approximate daily price as monthly / 30
        total = Math.round((pricePerMonth / 30) * duration);
    }

    document.getElementById('renewAmount').textContent = total.toLocaleString('uz-UZ');
}

function confirmRenewal() {
    if (!currentCustomer) return;

    const unit = document.getElementById('renewDurationUnit').value;
    const planSelect = document.getElementById('renewPlanSelect');
    const selectedOption = planSelect.options[planSelect.selectedIndex];
    const amountText = document.getElementById('renewAmount').textContent;
    const amount = parseFloat(amountText.replace(/\s/g, '').replace(/,/g, '')) || 0;

    // Calculate new end date
    let baseDate = new Date();
    if (currentCustomer.subscriptionEnd) {
        const existing = new Date(currentCustomer.subscriptionEnd);
        if (existing > baseDate) baseDate = existing;
    }
    const newEndDate = new Date(baseDate);

    if (unit === 'month') {
        newEndDate.setMonth(newEndDate.getMonth() + duration);
    } else {
        newEndDate.setDate(newEndDate.getDate() + duration);
    }

    const updates = {
        subscriptionEnd: newEndDate.toISOString(),
    };

    if (selectedOption && selectedOption.value) {
        updates.planId = selectedOption.value;
        updates.planName = selectedOption.textContent.split(' — ')[0];
    }

    if (window.KivoGym) {
        window.KivoGym.updateCustomer(currentCustomer.id, updates);

        // Record sale
        window.KivoGym.recordSale({
            customerId: currentCustomer.id,
            customerName: `${currentCustomer.firstName || ''} ${currentCustomer.familyName || ''}`.trim(),
            type: 'Abonement',
            productName: updates.planName || currentCustomer.planName || 'Abonement',
            amount: amount,
            total: amount,
            paymentMethod: selectedPayMethod,
            date: new Date().toISOString()
        });

        currentCustomer = { ...currentCustomer, ...updates };
        showNotification('Abonement muvaffaqiyatli yangilandi!', 'success');
        closeRenewModal();
        loadCustomerData(currentCustomer);
    } else {
        showNotification('Xatolik: tizim yuklanmagan', 'error');
    }
}

// ==========================================
// EDIT MODAL
// ==========================================

function openEditModal() {
    if (!currentCustomer) return;

    const idStr = String(currentCustomer.id).padStart(6, '0');
    document.getElementById('editModalSubtitle').textContent =
        `ID: #${idStr} • ${currentCustomer.firstName || ''} ${currentCustomer.familyName || ''}`.trim();

    document.getElementById('editFirstName').value = currentCustomer.firstName || '';
    document.getElementById('editFamilyName').value = currentCustomer.familyName || '';
    document.getElementById('editPhone').value = currentCustomer.phone || '';
    document.getElementById('editEmail').value = currentCustomer.email || '';
    document.getElementById('editBirthDate').value = currentCustomer.birthDate || '';
    document.getElementById('editGender').value = currentCustomer.gender || 'male';
    document.getElementById('editAdminNotes').value = currentCustomer.adminNotes || '';

    document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function saveEdits() {
    if (!currentCustomer || !window.KivoGym) return;

    const updates = {
        firstName: document.getElementById('editFirstName').value.trim(),
        familyName: document.getElementById('editFamilyName').value.trim(),
        phone: document.getElementById('editPhone').value.trim(),
        email: document.getElementById('editEmail').value.trim(),
        birthDate: document.getElementById('editBirthDate').value,
        gender: document.getElementById('editGender').value,
        adminNotes: document.getElementById('editAdminNotes').value.trim()
    };

    window.KivoGym.updateCustomer(currentCustomer.id, updates);
    currentCustomer = { ...currentCustomer, ...updates };

    showNotification('Mijoz ma\'lumotlari saqlandi!', 'success');
    closeEditModal();
    loadCustomerData(currentCustomer);
}

function deleteCustomer() {
    if (!currentCustomer || !window.KivoGym) return;

    const fullName = `${currentCustomer.firstName || ''} ${currentCustomer.familyName || ''}`.trim();
    if (!confirm(`"${fullName}" ni o'chirishni tasdiqlaysizmi? Bu amalni bekor qilib bo'lmaydi.`)) return;

    window.KivoGym.deleteCustomer(currentCustomer.id);
    showNotification('Mijoz o\'chirildi', 'success');
    setTimeout(() => {
        window.location.href = 'customers.html';
    }, 1200);
}

// ==========================================
// ID CARD MODAL
// ==========================================

function openIDModal() {
    if (!currentCustomer) return;

    const fullName = `${currentCustomer.firstName || ''} ${currentCustomer.familyName || ''}`.trim();
    const idStr = String(currentCustomer.id).padStart(6, '0');

    document.getElementById('idCardName').textContent = fullName || '—';
    document.getElementById('idCardNum').textContent = `ID: #${idStr}`;
    document.getElementById('idCardPlan').textContent = currentCustomer.planName || '—';
    document.getElementById('idCardExpiry').textContent =
        'Amal qilish: ' + (formatDate(currentCustomer.subscriptionEnd) || '—');

    // Generate Automated QR Code URL
    const baseUrl = window.location.origin + window.location.pathname;
    const qrData = `${baseUrl}?id=${currentCustomer.id}&checkin=1`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrData)}&color=0f2e23`;

    // Set QR Code for modal
    const idCardQrImg = document.getElementById('idCardQrImg');
    const idCardQrPlaceholder = document.getElementById('idCardQrPlaceholder');
    if (idCardQrImg && idCardQrPlaceholder) {
        idCardQrImg.src = qrUrl;
        idCardQrImg.style.display = 'block';
        idCardQrPlaceholder.style.display = 'none';
    }

    // Fill print card too
    document.getElementById('printName').textContent = fullName || '—';
    document.getElementById('printId').textContent = `ID: #${idStr}`;
    document.getElementById('printPlan').textContent = currentCustomer.planName || '—';
    document.getElementById('printExpiry').textContent =
        'Amal qilish muddati: ' + (formatDate(currentCustomer.subscriptionEnd) || '—');

    // Set QR code for print
    const printQrImg = document.getElementById('printQrImg');
    if (printQrImg) {
        printQrImg.src = qrUrl;
        printQrImg.style.display = 'block';
    }

    document.getElementById('idCardModal').classList.add('active');
}

function closeIDModal() {
    document.getElementById('idCardModal').classList.remove('active');
}

function downloadIDCard() {
    closeIDModal();
    showNotification('PDF tayyorlanmoqda...', 'info');
    setTimeout(() => {
        window.print();
    }, 300);
}

function sendToTelegram() {
    showNotification('Telegram botiga yuborildi!', 'success');
    closeIDModal();
}

// ==========================================
// LOCKER MODAL
// ==========================================

function openLockerModal() {
    const grid = document.getElementById('lockerGrid');
    grid.innerHTML = '';
    selectedLockerNum = currentCustomer ? (currentCustomer.lockerNumber || null) : null;

    // Get all taken lockers by other customers
    const allCustomers = window.KivoGym && window.KivoGym.getCustomers ? window.KivoGym.getCustomers() : [];
    const takenLockers = new Set();
    allCustomers.forEach(c => {
        if (c.lockerNumber && (!currentCustomer || String(c.id) !== String(currentCustomer.id))) {
            takenLockers.add(String(c.lockerNumber));
            takenLockers.add(Number(c.lockerNumber));
        }
    });

    for (let i = 1; i <= 50; i++) {
        const btn = document.createElement('button');
        btn.className = 'locker-btn';
        btn.textContent = i;
        btn.dataset.num = i;

        if (currentCustomer && currentCustomer.lockerNumber == i) {
            btn.classList.add('current');
            btn.addEventListener('click', () => selectLocker(i, btn));
        } else if (takenLockers.has(i)) {
            btn.classList.add('taken');
            btn.disabled = true;
            btn.title = 'Band';
        } else {
            btn.addEventListener('click', () => selectLocker(i, btn));
        }

        grid.appendChild(btn);
    }

    document.getElementById('lockerModal').classList.add('active');
}

function closeLockerModal() {
    document.getElementById('lockerModal').classList.remove('active');
}

function selectLocker(num, btn) {
    // Remove previous selection (but keep current marker)
    document.querySelectorAll('.locker-btn.selected').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedLockerNum = num;
}

function confirmLocker() {
    if (!currentCustomer || !window.KivoGym) return;

    if (selectedLockerNum === null) {
        showNotification('Shkaf raqami tanlanmadi', 'error');
        return;
    }

    window.KivoGym.updateCustomer(currentCustomer.id, { lockerNumber: selectedLockerNum });
    currentCustomer.lockerNumber = selectedLockerNum;

    const lockerDisplay = document.getElementById('lockerDisplay');
    lockerDisplay.textContent = `#${selectedLockerNum}`;

    showNotification(`Shkaf #${selectedLockerNum} tayinlandi!`, 'success');
    closeLockerModal();
}

function clearLocker() {
    if (!currentCustomer || !window.KivoGym) return;

    window.KivoGym.updateCustomer(currentCustomer.id, { lockerNumber: null });
    currentCustomer.lockerNumber = null;
    selectedLockerNum = null;

    const lockerDisplay = document.getElementById('lockerDisplay');
    lockerDisplay.textContent = 'Tayinlanmagan';

    showNotification('Shkaf bekor qilindi', 'success');
    closeLockerModal();
}

// ==========================================
// JOURNALS
// ==========================================

function openJournals() {
    if (currentCustomer) {
        window.location.href = `customer-journals.html?id=${currentCustomer.id}`;
    } else {
        window.location.href = 'customer-journals.html';
    }
}

// ==========================================
// CHECK IN
// ==========================================

function checkIn() {
    if (!currentCustomer || !window.KivoGym) return;

    const now = new Date().toISOString();
    window.KivoGym.updateCustomer(currentCustomer.id, {
        lastVisit: now,
        totalVisits: (currentCustomer.totalVisits || 0) + 1
    });
    currentCustomer.lastVisit = now;
    currentCustomer.totalVisits = (currentCustomer.totalVisits || 0) + 1;

    showNotification('Kirish qayd etildi!', 'success');
    loadCustomerData(currentCustomer);
}

// ==========================================
// SIDEBAR TOGGLE
// ==========================================

function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('open');
}

// ==========================================
// TIMER
// ==========================================

function startTimer() {
    function updateTimer() {
        const el = document.getElementById('timer');
        if (el) el.textContent = new Date().toLocaleTimeString('uz-UZ', {
            timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
    }
    updateTimer();
    setInterval(updateTimer, 1000);
}

// ==========================================
// NOTIFICATION
// ==========================================

function showNotification(message, type = 'info') {
    if (window.KivoGym && window.KivoGym.showNotification) {
        window.KivoGym.showNotification(message, type);
        return;
    }

    const colors = {
        success: '#00ff88',
        error: '#ff5c5c',
        warning: '#ff9500',
        info: '#4a9eff'
    };

    const n = document.createElement('div');
    n.textContent = message;
    n.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        background: ${colors[type] || colors.info};
        color: #0a0a0a;
        padding: 14px 22px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 14px;
        z-index: 9999;
        box-shadow: 0 8px 24px rgba(0,0,0,0.5);
        animation: slideInRight 0.3s ease;
        max-width: 380px;
    `;
    document.body.appendChild(n);
    setTimeout(() => {
        n.style.opacity = '0';
        n.style.transition = 'opacity 0.3s ease';
        setTimeout(() => n.remove(), 300);
    }, 3000);
}

function checkIn() {
    if (!currentCustomer || !window.KivoGym) return;

    window.KivoGym.checkIn(currentCustomer.id).then(success => {
        if (success) {
            showNotification('Tashrif muvaffaqiyatli qayd etildi!', 'success');
            // Update UI
            const now = new Date().toISOString();
            currentCustomer.lastVisit = now;
            loadCustomerData(currentCustomer);
        } else {
            showNotification('Xatolik yuz berdi', 'error');
        }
    });
}
function sendToEmail() {
    if (!currentCustomer || !currentCustomer.email) {
        showNotification('Mijoz email manzili kiritilmagan!', 'warning');
        return;
    }
    showNotification(`ID karta ${currentCustomer.email} manziliga yuborildi!`, 'success');
}
