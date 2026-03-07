// ==========================================
// PLANS PAGE - JavaScript
// ==========================================

let currentPlanType = 'daily';
let editingPlanId = null; // Track which plan is being edited

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('📋 Plans page initialized');

    // Start timer
    startTimer();

    onAppReady(renderPlans);

    // Setup form submission
    const planForm = document.getElementById('planForm');
    if (planForm) {
        planForm.addEventListener('submit', savePlan);
    }
});

// ==========================================
// PLAN RENDERING
// ==========================================

function renderPlans() {
    const plans = window.KivoGym ? window.KivoGym.getPlans() : [];
    const emptyState = document.getElementById('emptyState');
    const plansGrid = document.getElementById('plansGrid');
    const plansList = document.getElementById('plansList');

    if (plans.length === 0) {
        emptyState.style.display = 'block';
        plansGrid.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        plansGrid.style.display = 'block';

        // Render plan cards
        plansList.innerHTML = plans.map(plan => createPlanCard(plan)).join('');
    }
}

function createPlanCard(plan) {
    const amenitiesHTML = plan.amenities && plan.amenities.length > 0
        ? plan.amenities.map(amenity => `<span class="plan-amenity">${amenity}</span>`).join('')
        : '<span class="plan-amenity">Asosiy xizmatlar</span>';

    const durationText = plan.type === 'daily'
        ? `${plan.duration} kunlik`
        : `${plan.duration} tashriflik`;

    const timeSchedule = plan.timeSchedule
        ? `<div class="plan-schedule">🕐 ${plan.startTime} - ${plan.endTime}</div>`
        : '';

    return `
        <div class="plan-card">
            <div class="plan-card-header">
                <div class="plan-name">${plan.name}</div>
                ${plan.category ? `<div class="plan-category">${plan.category}</div>` : ''}
            </div>
            <div class="plan-price">${formatCurrency(plan.price)}</div>
            <div class="plan-duration">${durationText}</div>
            ${timeSchedule}
            <div class="plan-amenities">
                ${amenitiesHTML}
            </div>
            <div class="plan-actions">
                <button class="btn-secondary" onclick="editPlan('${plan.id}')">
                    ✏️ Tahrirlash
                </button>
                <button class="btn-secondary" onclick="deletePlanConfirm('${plan.id}')">
                    🗑️ O'chirish
                </button>
            </div>
        </div>
    `;
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openPlanModal(planId = null) {
    const modal = document.getElementById('planModal');
    const modalTitle = modal.querySelector('.modal-header h2');
    const modalDesc = modal.querySelector('.modal-header p');
    const saveButton = modal.querySelector('.btn-primary');

    modal.classList.add('active');

    if (planId) {
        // Edit mode
        editingPlanId = planId;
        modalTitle.textContent = 'Tarifni tahrirlash';
        modalDesc.textContent = 'Mavjud tarif ma\'lumotlarini yangilang';
        saveButton.innerHTML = '<span>💾</span> O\'zgarishlarni saqlash';
        loadPlanData(planId);
    } else {
        // Create mode
        editingPlanId = null;
        modalTitle.textContent = 'Tarif yaratish';
        modalDesc.textContent = 'Yangi xizmat turini tez va oson qo\'shing';
        saveButton.innerHTML = '<span>💾</span> Saqlash';
        resetPlanForm();
    }
}

function closePlanModal() {
    const modal = document.getElementById('planModal');
    modal.classList.remove('active');
    resetPlanForm();
}

function resetPlanForm() {
    document.getElementById('planForm').reset();
    currentPlanType = 'daily';

    // Reset plan type selector
    document.querySelectorAll('.plan-type-option').forEach(option => {
        option.classList.remove('active');
    });
    document.querySelector('[data-type="daily"]').classList.add('active');

    // Reset amenities to default
    const amenitiesContainer = document.querySelector('.amenities-container');
    amenitiesContainer.innerHTML = `
        <div class="amenity-tag" data-amenity="Dush">
            Dush
            <button type="button" class="amenity-remove" onclick="removeAmenity(this)">✕</button>
        </div>
        <div class="amenity-tag" data-amenity="Trenajorlar">
            Trenajorlar
            <button type="button" class="amenity-remove" onclick="removeAmenity(this)">✕</button>
        </div>
        <div class="amenity-tag" data-amenity="WiFi">
            WiFi
            <button type="button" class="amenity-remove" onclick="removeAmenity(this)">✕</button>
        </div>
        <input type="text" id="amenityInput" class="amenity-input" placeholder="Xususiyat yozish..." onkeypress="handleAmenityInput(event)">
        <button type="button" class="amenity-add" onclick="addAmenity()">➕</button>
    `;

    // Hide time schedule fields
    document.getElementById('timeScheduleFields').style.display = 'none';
    document.getElementById('timeSchedule').checked = false;

    updateDurationLabel();
}

// ==========================================
// PLAN TYPE SELECTION
// ==========================================

function selectPlanType(type) {
    currentPlanType = type;

    // Update UI
    document.querySelectorAll('.plan-type-option').forEach(option => {
        option.classList.remove('active');
    });
    document.querySelector(`[data-type="${type}"]`).classList.add('active');

    updateDurationLabel();
}

function updateDurationLabel() {
    const durationLabel = document.getElementById('durationLabel');
    const durationSuffix = document.getElementById('durationSuffix');

    if (currentPlanType === 'daily') {
        durationLabel.textContent = 'Amal qilish muddati (Kun/Dars)';
        durationSuffix.textContent = 'soni';
    } else {
        durationLabel.textContent = 'Darslar soni';
        durationSuffix.textContent = 'ta';
    }
}

// ==========================================
// TIME SCHEDULE
// ==========================================

function toggleTimeSchedule() {
    const checkbox = document.getElementById('timeSchedule');
    const fields = document.getElementById('timeScheduleFields');

    if (checkbox.checked) {
        fields.style.display = 'block';
    } else {
        fields.style.display = 'none';
    }
}

// ==========================================
// AMENITIES MANAGEMENT
// ==========================================

function addAmenity() {
    const input = document.getElementById('amenityInput');
    const value = input.value.trim();

    if (value) {
        const container = document.querySelector('.amenities-container');
        const addButton = container.querySelector('.amenity-add');

        const tag = document.createElement('div');
        tag.className = 'amenity-tag';
        tag.setAttribute('data-amenity', value);
        tag.innerHTML = `
            ${value}
            <button type="button" class="amenity-remove" onclick="removeAmenity(this)">✕</button>
        `;

        container.insertBefore(tag, input);
        input.value = '';
    }
}

function removeAmenity(button) {
    button.parentElement.remove();
}

function handleAmenityInput(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        addAmenity();
    }
}

function getAmenities() {
    const tags = document.querySelectorAll('.amenity-tag');
    return Array.from(tags).map(tag => tag.getAttribute('data-amenity'));
}

// ==========================================
// SAVE PLAN
// ==========================================

async function savePlan(event) {
    event.preventDefault();

    const planData = {
        name: document.getElementById('planName').value,
        category: document.getElementById('planCategory').value,
        type: currentPlanType,
        duration: parseInt(document.getElementById('planDuration').value),
        price: parseInt(document.getElementById('planPrice').value),
        timeSchedule: document.getElementById('timeSchedule').checked,
        startTime: document.getElementById('startTime').value,
        endTime: document.getElementById('endTime').value,
        amenities: getAmenities()
    };

    // Validate
    if (!planData.name || !planData.duration || planData.price === undefined) {
        showNotification('Iltimos, barcha majburiy maydonlarni to\'ldiring!', 'error');
        return;
    }

    // Save using KivoGym API
    if (window.KivoGym) {
        if (editingPlanId) {
            await window.KivoGym.updatePlan(editingPlanId, planData);
        } else {
            await window.KivoGym.addPlan(planData);
        }
        closePlanModal();
        renderPlans();
    } else {
        console.error('KivoGym API not available');
        showNotification('Xatolik yuz berdi!', 'error');
    }
}

// ==========================================
// EDIT & DELETE
// ==========================================

function editPlan(planId) {
    openPlanModal(planId);
}

function loadPlanData(planId) {
    const plans = window.KivoGym.getPlans();
    const plan = plans.find(p => p.id === planId);

    if (plan) {
        document.getElementById('planName').value = plan.name;
        document.getElementById('planCategory').value = plan.category || '';
        document.getElementById('planDuration').value = plan.duration;
        document.getElementById('planPrice').value = plan.price;

        selectPlanType(plan.type);

        if (plan.timeSchedule) {
            document.getElementById('timeSchedule').checked = true;
            document.getElementById('startTime').value = plan.startTime;
            document.getElementById('endTime').value = plan.endTime;
            toggleTimeSchedule();
        }

        // Load amenities
        if (plan.amenities && plan.amenities.length > 0) {
            const container = document.querySelector('.amenities-container');
            container.innerHTML = plan.amenities.map(amenity => `
                <div class="amenity-tag" data-amenity="${amenity}">
                    ${amenity}
                    <button type="button" class="amenity-remove" onclick="removeAmenity(this)">✕</button>
                </div>
            `).join('') + `
                <input type="text" id="amenityInput" class="amenity-input" placeholder="Xususiyat yozish..." onkeypress="handleAmenityInput(event)">
                <button type="button" class="amenity-add" onclick="addAmenity()">➕</button>
            `;
        }
    }
}

function deletePlanConfirm(planId) {
    const plans = window.KivoGym.getPlans();
    const plan = plans.find(p => p.id === planId);

    if (!plan) return;

    // Create custom confirmation modal
    const confirmModal = document.createElement('div');
    confirmModal.className = 'modal active';
    confirmModal.innerHTML = `
        <div class="modal-overlay"></div>
        <div class="modal-content" style="max-width: 500px; text-align: center;">
            <div class="delete-confirm-icon" style="margin: 0 auto 20px; width: 80px; height: 80px; border-radius: 50%; background: rgba(239, 68, 68, 0.1); display: flex; align-items: center; justify-content: center;">
                <div style="width: 50px; height: 50px; border-radius: 50%; background: rgba(239, 68, 68, 0.2); display: flex; align-items: center; justify-content: center; font-size: 24px;">⚠️</div>
            </div>
            <h2 style="margin-bottom: 10px; font-size: 24px;">Tarifni o'chirishni tasdiqlaysizmi?</h2>
            <p style="color: var(--color-text-secondary); margin-bottom: 30px;">
                Ushbu amalni ortga qaytarib bo'lmaydi. Ushbu tarifga biriktirilan mijozlar ma'lumotlari saqlanib qoladi, lekin yangi sotuvlar to'xtatiladi.
            </p>
            <div style="display: flex; gap: 15px; justify-content: center;">
                <button class="btn-secondary" onclick="this.closest('.modal').remove()" style="flex: 1; max-width: 200px;">
                    Bekor qilish
                </button>
                <button class="btn-danger" onclick="confirmDeletePlan('${planId}')" style="flex: 1; max-width: 200px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; border: none;">
                    🗑️ Ha, o'chirish
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(confirmModal);
}

async function confirmDeletePlan(planId) {
    if (window.KivoGym) {
        await window.KivoGym.deletePlan(planId);
        renderPlans();
    }
    // Remove confirmation modal
    document.querySelector('.modal.active').remove();
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatCurrency(amount) {
    return `${amount.toLocaleString('uz-UZ')} UZS`;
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

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    const modal = document.getElementById('planModal');
    if (e.target === modal) {
        closePlanModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closePlanModal();
    }
});
