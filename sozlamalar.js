// ==========================================
// SETTINGS PAGE - JavaScript
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    startTimer();
    onAppReady(() => { loadSettings(); loadStats(); });
});

function loadSettings() {
    const s = window.KivoGym ? window.KivoGym.getSettings() : {};
    if (s.gymName) document.getElementById('gymName').value = s.gymName;
    if (s.gymAddress) document.getElementById('gymAddress').value = s.gymAddress;
    if (s.gymPhone) document.getElementById('gymPhone').value = s.gymPhone;
    if (s.gymWebsite) document.getElementById('gymWebsite').value = s.gymWebsite;
    if (s.currency) document.getElementById('currency').value = s.currency;
    if (s.timezone) document.getElementById('timezone').value = s.timezone;
    if (s.adminFirstName) document.getElementById('adminFirstName').value = s.adminFirstName;
    if (s.adminLastName) document.getElementById('adminLastName').value = s.adminLastName;
    if (s.adminRole) document.getElementById('adminRole').value = s.adminRole;
    if (s.adminPhone) document.getElementById('adminPhone').value = s.adminPhone;

    const avatar = document.getElementById('profileAvatar');
    if (avatar && s.adminFirstName) avatar.textContent = s.adminFirstName[0].toUpperCase();

    // Load discounts
    if (s.discounts) {
        if (document.getElementById('discountM1')) document.getElementById('discountM1').value = s.discounts.m1;
        if (document.getElementById('discountM3')) document.getElementById('discountM3').value = s.discounts.m3;
        if (document.getElementById('discountM6')) document.getElementById('discountM6').value = s.discounts.m6;
        if (document.getElementById('discountM12')) document.getElementById('discountM12').value = s.discounts.m12;
    }
}

function loadStats() {
    const customers = window.KivoGym ? window.KivoGym.getCustomers() : [];
    const plans = window.KivoGym ? window.KivoGym.getPlans() : [];
    const products = window.KivoGym ? window.KivoGym.getProducts() : [];
    const sales = window.KivoGym ? window.KivoGym.getSales() : [];

    document.getElementById('statCustomers').textContent = customers.length;
    document.getElementById('statPlans').textContent = plans.length;
    document.getElementById('statProducts').textContent = products.length;
    document.getElementById('statSales').textContent = sales.length;
}

function saveGymInfo() {
    const updates = {
        gymName: document.getElementById('gymName').value,
        gymAddress: document.getElementById('gymAddress').value,
        gymPhone: document.getElementById('gymPhone').value,
        gymWebsite: document.getElementById('gymWebsite').value,
    };
    if (window.KivoGym) window.KivoGym.updateSettings(updates);
    showNotification('Klub ma\'lumotlari saqlandi!', 'success');
}

function saveProfile() {
    const firstName = document.getElementById('adminFirstName').value;
    const updates = {
        adminFirstName: firstName,
        adminLastName: document.getElementById('adminLastName').value,
        adminRole: document.getElementById('adminRole').value,
        adminPhone: document.getElementById('adminPhone').value,
    };
    if (window.KivoGym) window.KivoGym.updateSettings(updates);
    const avatar = document.getElementById('profileAvatar');
    if (avatar && firstName) avatar.textContent = firstName[0].toUpperCase();
    showNotification('Profil ma\'lumotlari saqlandi!', 'success');
}

function saveSystemSettings() {
    const updates = {
        currency: document.getElementById('currency').value,
        timezone: document.getElementById('timezone').value,
        language: document.getElementById('language').value,
        autoBackup: document.getElementById('autoBackup').checked,
        notifications: document.getElementById('notifications').checked,
    };
    if (window.KivoGym) window.KivoGym.updateSettings(updates);
    showNotification('Tizim sozlamalari saqlandi!', 'success');
}

function saveDiscountSettings() {
    const updates = {
        discounts: {
            m1: parseInt(document.getElementById('discountM1').value) || 0,
            m3: parseInt(document.getElementById('discountM3').value) || 0,
            m6: parseInt(document.getElementById('discountM6').value) || 0,
            m12: parseInt(document.getElementById('discountM12').value) || 0,
        }
    };
    if (window.KivoGym) window.KivoGym.updateSettings(updates);
    showNotification('Tarif chegirmalari saqlandi!', 'success');
}

function changeAvatar() {
    showNotification('Rasm o\'zgartirish tez orada qo\'shiladi!', 'info');
}

// ── localStorage → Server migration ─────────────────────────────────────
async function migrateFromLocalStorage() {
    showNotification('Server o\'chirilganligi sababli ushbu bo\'lim faol emas.', 'warning');
}

function togglePassVis(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🙈';
    } else {
        input.type = 'password';
        btn.textContent = '👁';
    }
}

async function changePassword() {
    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (!current || !newPass || !confirm) {
        showNotification('Barcha maydonlarni to\'ldiring!', 'error');
        return;
    }
    if (newPass.length < 6) {
        showNotification('Yangi parol kamida 6 ta belgi bo\'lishi kerak!', 'error');
        return;
    }
    if (newPass !== confirm) {
        showNotification('Yangi parollar mos kelmadi!', 'error');
        document.getElementById('confirmPassword').value = '';
        return;
    }

    if (current !== 'admin123') {
        showNotification('Joriy parol noto\'g\'ri!', 'error');
        document.getElementById('currentPassword').value = '';
        return;
    }

    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    showNotification('Server yo\'qligi tufayli parol o\'zgarmaydi. Bu demo funksiyasi!', 'info');
}

function exportData() {
    const state = window.KivoGym ? window.KivoGym.state : {};
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kivo-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Ma\'lumotlar eksport qilindi!', 'success');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                localStorage.setItem('kivo_gym_data', JSON.stringify(data));
                showNotification('Ma\'lumotlar import qilindi! Sahifani yangilang.', 'success');
                setTimeout(() => location.reload(), 1500);
            } catch {
                showNotification('Xato fayl formati!', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function confirmClearData() {
    document.getElementById('clearConfirmModal').classList.add('active');
}

function closeClearModal() {
    document.getElementById('clearConfirmModal').classList.remove('active');
}

function clearAllData() {
    localStorage.removeItem('kivo_gym_data');
    closeClearModal();
    showNotification('Barcha ma\'lumotlar o\'chirildi!', 'success');
    setTimeout(() => location.reload(), 1200);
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

function showNotification(message, type = 'info') {
    if (window.KivoGym) { window.KivoGym.showNotification(message, type); return; }
    alert(message);
}
