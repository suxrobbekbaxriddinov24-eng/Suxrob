// ==========================================
// CUSTOMERS PAGE - JavaScript
// ==========================================

let currentStep = 1;
let selectedPlan = null;
let selectedDuration = null;
let selectedPaymentMethod = 'cash';
let currentFilter = 'all';
let capturedPhoto = null;
let currentPage = 1;
const PAGE_SIZE = 10;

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
    console.log('👥 Customers page initialized');

    // Start timer
    startTimer();

    // app.js will call window.onDataLoaded() after fetching data from API
    onAppReady(renderCustomers);

    // Setup form submission
    const customerForm = document.getElementById('customerForm');
    if (customerForm) {
        customerForm.addEventListener('submit', saveCustomer);
    }

    // Setup payment method selection
    setupPaymentMethods();
});

// ==========================================
// CUSTOMER RENDERING
// ==========================================

function renderCustomers() {
    const customers = window.KivoGym ? window.KivoGym.getCustomers() : [];
    const emptyState = document.getElementById('emptyState');
    const customersContainer = document.getElementById('customersContainer');
    const tableBody = document.getElementById('customersTableBody');

    if (customers.length === 0) {
        emptyState.style.display = 'block';
        customersContainer.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        customersContainer.style.display = 'block';

        // Filter customers
        const filteredCustomers = filterCustomersByStatus(customers);
        const totalFiltered = filteredCustomers.length;
        const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

        // Clamp page
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const start = (currentPage - 1) * PAGE_SIZE;
        const end = Math.min(start + PAGE_SIZE, totalFiltered);
        const pageCustomers = filteredCustomers.slice(start, end);

        // Render customer rows
        tableBody.innerHTML = pageCustomers.map(customer => createCustomerRow(customer)).join('');

        // Update pagination
        renderPagination(totalFiltered, totalPages, start + 1, end);
    }
}

function renderPagination(total, totalPages, from, to) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');
    if (!info || !controls) return;

    info.textContent = `Jami ${total} ta mijozdan ${from}-${to} ko'rsatilmoqda`;

    const btns = [];

    // Prev button
    btns.push(`<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">‹</button>`);

    // Page number buttons — show smart window around current page
    const delta = 2;
    const range = [];
    for (let i = Math.max(1, currentPage - delta); i <= Math.min(totalPages, currentPage + delta); i++) {
        range.push(i);
    }

    if (range[0] > 1) {
        btns.push(`<button class="pagination-btn" onclick="goToPage(1)">1</button>`);
        if (range[0] > 2) btns.push(`<button class="pagination-btn" disabled>…</button>`);
    }
    range.forEach(p => {
        btns.push(`<button class="pagination-btn ${p === currentPage ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`);
    });
    if (range[range.length - 1] < totalPages) {
        if (range[range.length - 1] < totalPages - 1) btns.push(`<button class="pagination-btn" disabled>…</button>`);
        btns.push(`<button class="pagination-btn" onclick="goToPage(${totalPages})">${totalPages}</button>`);
    }

    // Next button
    btns.push(`<button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">›</button>`);

    controls.innerHTML = btns.join('');
}

function goToPage(page) {
    currentPage = page;
    renderCustomers();
    // Scroll table into view
    const table = document.querySelector('.customers-table-container');
    if (table) table.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function createCustomerRow(customer) {
    const status = getCustomerStatus(customer);
    const statusClass = status.toLowerCase().replace(' ', '-');
    const lastVisit = customer.lastVisit ? formatRelativeTime(customer.lastVisit) : 'Hech qachon';

    return `
        <tr>
            <td>
                <div class="customer-info">
                    <div class="customer-avatar">
                        ${customer.photo ? `<img src="${customer.photo}" alt="${customer.name}">` : '👤'}
                    </div>
                    <div class="customer-details">
                        <div class="customer-name">${customer.firstName} ${customer.familyName || ''}</div>
                        <div class="customer-id">ID: #${customer.id.toString().slice(-6)}</div>
                    </div>
                </div>
            </td>
            <td>${customer.phone}</td>
            <td>
                <div class="subscription-info">
                    <div class="subscription-name">${customer.planName || 'Yo\'q'}</div>
                    ${customer.planDuration ? `<div class="subscription-remaining">${customer.planDuration}</div>` : ''}
                </div>
            </td>
            <td>
                <span class="status-badge ${statusClass}">
                    ${getStatusIcon(status)} ${status}
                </span>
            </td>
            <td>${lastVisit}</td>
            <td>
                <div class="table-actions">
                    <button class="action-btn" onclick="checkInCustomer('${customer.id}')" title="Tashrif (+)">
                        📥
                    </button>
                    <button class="action-btn" onclick="viewCustomer('${customer.id}')" title="Ko'rish">
                        👁️
                    </button>
                    <button class="action-btn" onclick="renewSubscription('${customer.id}')" title="Yangilash">
                        🔄
                    </button>
                    <button class="action-btn" onclick="editCustomer('${customer.id}')" title="Tahrirlash">
                        ✏️
                    </button>
                </div>
            </td>
        </tr>
    `;
}

function getCustomerStatus(customer) {
    if (!customer.subscriptionEnd) return 'Faol emas';

    const endDate = new Date(customer.subscriptionEnd);
    const now = new Date();

    if (endDate > now) {
        return 'Faol';
    } else {
        return 'Faol emas';
    }
}

function getStatusIcon(status) {
    switch (status) {
        case 'Faol': return '●';
        case 'Faol emas': return '●';
        case 'Qarzdor': return '●';
        default: return '●';
    }
}

// ==========================================
// FILTERING
// ==========================================

function setFilter(filter) {
    currentFilter = filter;
    currentPage = 1; // Reset to first page on filter change

    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

    renderCustomers();
}

function filterCustomersByStatus(customers) {
    if (currentFilter === 'all') return customers;

    return customers.filter(customer => {
        const status = getCustomerStatus(customer);

        switch (currentFilter) {
            case 'active':
                return status === 'Faol';
            case 'expired':
                return status === 'Faol emas';
            case 'frozen':
                return status === 'Qarzdor';
            default:
                return true;
        }
    });
}

function filterCustomers() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const customers = window.KivoGym ? window.KivoGym.getCustomers() : [];

    const filtered = customers.filter(customer => {
        const name = `${customer.firstName} ${customer.familyName || ''}`.toLowerCase();
        const phone = customer.phone.toLowerCase();
        return name.includes(searchTerm) || phone.includes(searchTerm);
    });

    currentPage = 1; // Reset to page 1 on search
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const start = 0;
    const end = Math.min(PAGE_SIZE, filtered.length);
    const pageCustomers = filtered.slice(start, end);

    const tableBody = document.getElementById('customersTableBody');
    tableBody.innerHTML = pageCustomers.map(customer => createCustomerRow(customer)).join('');
    renderPagination(filtered.length, totalPages, filtered.length === 0 ? 0 : 1, end);
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openCustomerModal() {
    const modal = document.getElementById('customerModal');
    modal.classList.add('active');

    // Reset to step 1
    currentStep = 1;
    updateStepDisplay();

    // Load available plans
    loadPlansForSelection();

    // Reset form
    document.getElementById('customerForm').reset();
    selectedPlan = null;
    selectedDuration = null;
    capturedPhoto = null;
    const preview = document.getElementById('photoPreview');
    if (preview) preview.innerHTML = `<span class="camera-icon">📷</span><p>Rasm yuklash</p>`;
    const datesEl = document.getElementById('subscriptionDates');
    const totalPreview = document.getElementById('totalPreview');
    if (datesEl) datesEl.style.display = 'none';
    if (totalPreview) totalPreview.style.display = 'none';
}

function closeCustomerModal() {
    const modal = document.getElementById('customerModal');
    modal.classList.remove('active');
}

function nextStep() {
    if (currentStep === 1) {
        if (!validateStep1()) return;
        currentStep = 2;
        updatePaymentSummary();
    }
    updateStepDisplay();
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        updateStepDisplay();
    }
}

function updateStepDisplay() {
    // Update step indicators (2-step)
    const ind1 = document.getElementById('stepIndicator1');
    const ind2 = document.getElementById('stepIndicator2');
    if (ind1) ind1.classList.toggle('active', currentStep >= 1);
    if (ind2) ind2.classList.toggle('active', currentStep >= 2);

    // Update form steps
    document.querySelectorAll('.form-step').forEach((step, index) => {
        step.classList.toggle('active', index + 1 === currentStep);
    });

    // Update buttons
    const prevBtn = document.getElementById('prevStepBtn');
    const nextBtn = document.getElementById('nextStepBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (currentStep === 1) {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'inline-flex';
        submitBtn.style.display = 'none';
    } else {
        prevBtn.style.display = 'inline-flex';
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'inline-flex';
    }
}

// ==========================================
// PLAN SELECTION
// ==========================================

function loadPlansForSelection() {
    const plans = window.KivoGym ? window.KivoGym.getPlans() : [];
    const grid = document.getElementById('planSelectionGrid');

    if (plans.length === 0) {
        grid.innerHTML = '<p style="color: var(--color-text-secondary);">Hozircha tariflar mavjud emas. Avval tarif yarating.</p>';
        return;
    }

    grid.innerHTML = plans.map(plan => `
        <div class="plan-option ${selectedPlan && selectedPlan.id === plan.id ? 'selected' : ''}"
             onclick="selectPlan('${plan.id}', this)">
            <div class="plan-option-name">${plan.name}</div>
            <div class="plan-option-price">${formatCurrency(plan.price)}</div>
        </div>
    `).join('');
}

function selectPlan(planId, el) {
    const plans = window.KivoGym.getPlans();
    selectedPlan = plans.find(p => p.id === planId);
    selectedDuration = null;

    document.querySelectorAll('.plan-option').forEach(o => o.classList.remove('selected'));
    (el || event.target.closest('.plan-option')).classList.add('selected');

    // Load duration options
    loadSubscriptionOptions();

    // Hide date/total until duration is picked
    const datesEl = document.getElementById('subscriptionDates');
    const totalPreview = document.getElementById('totalPreview');
    if (datesEl) datesEl.style.display = 'none';
    if (totalPreview) totalPreview.style.display = 'none';
}

// ==========================================
// SUBSCRIPTION OPTIONS
// ==========================================

function loadSubscriptionOptions() {
    if (!selectedPlan) return;

    const container = document.getElementById('subscriptionOptions');

    const settings = window.KivoGym ? window.KivoGym.getSettings() : {};
    const d = settings.discounts || { m1: 0, m3: 10, m6: 15, m12: 25 };

    // Generate subscription duration options based on plan
    const durations = [
        { months: 1, discount: d.m1 || 0, label: '1 oy' },
        { months: 3, discount: d.m3 || 0, label: '3 oy' },
        { months: 6, discount: d.m6 || 0, label: '6 oy' },
        { months: 12, discount: d.m12 || 0, label: '12 oy' }
    ];

    container.innerHTML = durations.map(duration => {
        const price = selectedPlan.price * duration.months;
        const discountedPrice = price - (price * duration.discount / 100);
        const badges = { 3: 'TAVSIYA', 12: 'ENG FOYDALI' };

        return `
            <div class="subscription-option ${selectedDuration && selectedDuration.months === duration.months ? 'selected' : ''}"
                 onclick="selectDuration(${duration.months}, ${discountedPrice}, this)">
                ${badges[duration.months] ? `<span class="subscription-badge">${badges[duration.months]}</span>` : ''}
                <div class="subscription-duration">${duration.label}</div>
                <div class="subscription-prices">
                    ${duration.discount > 0 ? `<div class="subscription-price-old">${formatCurrency(price)}</div>` : ''}
                    <div class="subscription-price">${formatCurrency(discountedPrice)}</div>
                </div>
                ${duration.discount > 0 ? `<div class="subscription-discount">-${duration.discount}% chegirma</div>` : '<div class="subscription-discount">Chegirmasiz</div>'}
            </div>
        `;
    }).join('');
}

function selectDuration(months, price, el) {
    selectedDuration = { months, price };

    document.querySelectorAll('.subscription-option').forEach(o => o.classList.remove('selected'));
    (el || event.target.closest('.subscription-option')).classList.add('selected');

    // Show date range
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + months);
    const datesEl = document.getElementById('subscriptionDates');
    const rangeEl = document.getElementById('dateRangeText');
    if (datesEl) datesEl.style.display = 'flex';
    if (rangeEl) rangeEl.textContent = `${formatDate(startDate)} - ${formatDate(endDate)}`;

    // Show total
    const totalPreview = document.getElementById('totalPreview');
    const totalAmount = document.getElementById('totalPreviewAmount');
    if (totalPreview) totalPreview.style.display = 'flex';
    if (totalAmount) totalAmount.textContent = formatCurrency(price);
}

function updateDateRange() {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + selectedDuration.months);

    const dateRangeText = document.getElementById('dateRangeText');
    dateRangeText.textContent = `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

// ==========================================
// PAYMENT
// ==========================================

function setupPaymentMethods() {
    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', function () {
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
            this.classList.add('active');
            selectedPaymentMethod = this.getAttribute('data-method');
        });
    });
}

function updatePaymentSummary() {
    if (!selectedPlan || !selectedDuration) return;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + selectedDuration.months);

    const fullPrice = selectedPlan.price * selectedDuration.months;
    const durationDiscount = Math.round(((fullPrice - selectedDuration.price) / fullPrice) * 100);

    // Pre-fill the discount input with the duration's default discount
    const discountInput = document.getElementById('customDiscountPct');
    if (discountInput) discountInput.value = durationDiscount || '';

    const discountAmount = fullPrice - selectedDuration.price;
    const finalPrice = selectedDuration.price;

    document.getElementById('summaryPlan').textContent = selectedPlan.name;
    document.getElementById('summaryStart').textContent = formatDate(startDate);
    document.getElementById('summaryEnd').textContent = formatDate(endDate);
    document.getElementById('summaryPrice').textContent = formatCurrency(fullPrice);
    document.getElementById('summaryDiscount').textContent = discountAmount > 0
        ? `-${formatCurrency(discountAmount)}`
        : formatCurrency(0);
    document.getElementById('summaryTotal').textContent = formatCurrency(finalPrice);

    // Store base price for custom discount recalculation
    document._summaryFullPrice = fullPrice;
}

function applyCustomDiscount() {
    if (!selectedPlan || !selectedDuration) return;
    const fullPrice = document._summaryFullPrice || (selectedPlan.price * selectedDuration.months);
    const pctInput = document.getElementById('customDiscountPct');
    const pct = Math.min(100, Math.max(0, parseFloat(pctInput.value) || 0));
    const discountAmount = Math.round(fullPrice * pct / 100);
    const finalPrice = fullPrice - discountAmount;

    document.getElementById('summaryDiscount').textContent = discountAmount > 0
        ? `-${formatCurrency(discountAmount)}`
        : formatCurrency(0);
    document.getElementById('summaryTotal').textContent = formatCurrency(finalPrice);

    // Update selectedDuration.price so saveCustomer uses the right amount
    selectedDuration = { ...selectedDuration, price: finalPrice };
}


// ==========================================
// VALIDATION
// ==========================================

function validateStep1() {
    const firstName = document.getElementById('firstName').value;
    const phone = document.getElementById('phone').value;

    if (!firstName || !phone) {
        showNotification('Iltimos, ism va telefon raqamini kiriting!', 'error');
        return false;
    }

    if (!selectedPlan) {
        showNotification('Iltimos, xizmat turini tanlang!', 'error');
        return false;
    }

    if (!selectedDuration) {
        showNotification('Iltimos, muddatni tanlang!', 'error');
        return false;
    }

    return true;
}

// ==========================================
// SAVE CUSTOMER
// ==========================================

async function saveCustomer(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Yuklanmoqda...';
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + selectedDuration.months);

    const fullName = document.getElementById('firstName').value.trim();
    const nameParts = fullName.split(' ');
    const customerData = {
        firstName: nameParts[0] || fullName,
        familyName: nameParts.slice(1).join(' ') || '',
        phone: document.getElementById('phone').value,
        birthDate: document.getElementById('birthDate').value,
        gender: document.getElementById('gender').value,
        email: document.getElementById('email').value || '',
        adminNotes: document.getElementById('adminNotes').value,
        photo: capturedPhoto,
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        planDuration: `${selectedDuration.months} oy`,
        subscriptionStart: startDate.toISOString(),
        subscriptionEnd: endDate.toISOString(),
        paymentMethod: selectedPaymentMethod,
        amountPaid: selectedDuration.price,
        lastVisit: null
    };

    // Save using KivoGym API
    if (window.KivoGym) {
        const saved = await window.KivoGym.addCustomer(customerData);
        if (saved) {
            // Record initial payment as a sale
            await window.KivoGym.recordSale({
                customerId: saved.id,
                customerName: `${saved.firstName || ''} ${saved.familyName || ''}`.trim(),
                type: 'Abonement',
                productName: saved.planName || 'Abonement',
                amount: saved.amountPaid || 0,
                total: saved.amountPaid || 0,
                paymentMethod: saved.paymentMethod || 'cash',
                date: startDate.toISOString()
            });

            closeCustomerModal();
            renderCustomers();
        }
    } else {
        console.error('KivoGym API not available');
        showNotification('Xatolik yuz berdi!', 'error');
    }

    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '👤 Mijozni saqlash';
    }
}

// ==========================================
// CUSTOMER ACTIONS
// ==========================================

function viewCustomer(customerId) {
    // Navigate to customer detail page
    window.location.href = `customer-detail.html?id=${customerId}`;
}

function renewSubscription(customerId) {
    // Navigate to customer detail page and open renew modal
    window.location.href = `customer-detail.html?id=${customerId}&action=renew`;
}

function editCustomer(customerId) {
    // Navigate to customer detail page and open edit modal
    window.location.href = `customer-detail.html?id=${customerId}&action=edit`;
}

function triggerPhotoUpload() {
    document.getElementById('photoInput').click();
}

function handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        capturedPhoto = e.target.result;
        const preview = document.getElementById('photoPreview');
        preview.innerHTML = `<img src="${capturedPhoto}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`;
    };
    reader.readAsDataURL(file);
}

function capturePhoto() {
    triggerPhotoUpload();
}

let _camStream = null;

async function openCameraModal() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraStream');
    try {
        _camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        video.srcObject = _camStream;
        modal.style.display = 'flex';
    } catch (e) {
        showNotification("Kameraga ruxsat berilmadi yoki kamera topilmadi", 'error');
    }
}

function closeCameraModal() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraStream');
    if (_camStream) { _camStream.getTracks().forEach(t => t.stop()); _camStream = null; }
    video.srcObject = null;
    modal.style.display = 'none';
}

function captureFromCamera() {
    const video = document.getElementById('cameraStream');
    const canvas = document.getElementById('cameraCanvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    capturedPhoto = canvas.toDataURL('image/jpeg', 0.85);
    const preview = document.getElementById('photoPreview');
    preview.innerHTML = `<img src="${capturedPhoto}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`;
    closeCameraModal();
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatCurrency(amount) {
    return `${amount.toLocaleString('uz-UZ')} UZS`;
}

function formatDate(date) {
    if (typeof date === 'string') date = new Date(date);
    return date.toLocaleDateString('uz-UZ', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

function formatRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
        return `${diffMins} daqiqa oldin`;
    } else if (diffHours < 24) {
        return `${diffHours} soat oldin`;
    } else if (diffDays < 7) {
        return `${diffDays} kun oldin`;
    } else {
        return formatDate(date);
    }
}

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

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? 'var(--color-success)' :
            type === 'error' ? 'var(--color-error)' :
                type === 'warning' ? 'var(--color-warning)' :
                    'var(--color-info)'};
        color: var(--color-bg-primary);
        padding: var(--spacing-lg) var(--spacing-xl);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-xl);
        z-index: 1001;
        font-weight: 600;
        animation: slideIn 0.3s ease-out;
        max-width: 400px;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

function checkInCustomer(customerId) {
    if (!window.KivoGym) return;

    window.KivoGym.checkIn(customerId).then(success => {
        if (success) {
            showNotification('Tashrif muvaffaqiyatli qayd etildi!', 'success');
            renderCustomers(); // Refresh to update "Last Visit" time
        } else {
            showNotification('Xatolik: Mijoz topilmadi', 'error');
        }
    });
}
