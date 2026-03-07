// ==========================================
// KIVO GYM MANAGEMENT - INVENTORY PAGE
// ==========================================

// Module state
const InventoryState = {
    products: [],        // current filtered list rendered in the table
    pendingDeleteId: null,
    pendingImageBase64: null,
    editingId: null
};

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    startTimer();
    onAppReady(() => { loadProducts(); updateStats(); });
});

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

// ==========================================
// LOAD & RENDER PRODUCTS
// ==========================================

function loadProducts(filterTerm) {
    let products = window.KivoGym ? window.KivoGym.getProducts() : [];

    if (filterTerm && filterTerm.trim() !== '') {
        const term = filterTerm.trim().toLowerCase();
        products = products.filter(p =>
            (p.name && p.name.toLowerCase().includes(term)) ||
            (p.category && p.category.toLowerCase().includes(term)) ||
            (p.barcode && p.barcode.toLowerCase().includes(term))
        );
    }

    InventoryState.products = products;
    renderProductTable(products);
    toggleEmptyState(products.length === 0);
}

function renderProductTable(products) {
    const tbody = document.getElementById('productTableBody');
    if (!tbody) return;

    if (products.length === 0) {
        tbody.innerHTML = '';
        return;
    }

    tbody.innerHTML = products.map(p => buildProductRow(p)).join('');
}

function buildProductRow(product) {
    const isLowStock = (product.quantity || 0) < 10;

    // Image cell
    const imageCellHtml = product.image
        ? `<img src="${product.image}" alt="${escapeHtml(product.name)}" class="product-img">`
        : `<div class="product-img-placeholder">📦</div>`;

    // Status badge
    const statusBadge = isLowStock
        ? `<span class="status-badge status-badge--low"><span class="status-dot"></span>Kam qolgan</span>`
        : `<span class="status-badge status-badge--ok"><span class="status-dot"></span>Sotuvda</span>`;

    // Price display
    const sellPrice = formatNumber(product.price || 0);
    const buyPrice = formatNumber(product.purchasePrice || 0);

    return `
        <tr data-id="${product.id}">
            <td>${imageCellHtml}</td>
            <td>
                <div class="product-name-wrap">
                    <span class="product-name-text">${escapeHtml(product.name || '—')}</span>
                    ${product.barcode ? `<span class="product-barcode">${escapeHtml(product.barcode)}</span>` : ''}
                </div>
            </td>
            <td>
                ${product.category
            ? `<span class="category-chip">${escapeHtml(product.category)}</span>`
            : '<span style="color: var(--color-text-muted); font-size: 12px;">—</span>'
        }
            </td>
            <td>
                <div class="price-cell">
                    <span class="price-sell">${sellPrice} UZS</span>
                    <span class="price-buy">Sotib: ${buyPrice} UZS</span>
                </div>
            </td>
            <td>
                <div class="qty-cell">
                    <span class="qty-number" style="color: ${isLowStock ? 'var(--color-accent-red)' : 'var(--color-text-primary)'}">
                        ${product.quantity || 0}
                    </span>
                    <span class="qty-unit">${escapeHtml(product.unit || 'dona')}</span>
                </div>
            </td>
            <td>${statusBadge}</td>
            <td>
                <div class="table-actions">
                    <button class="action-btn action-btn--edit" onclick="openEditModal('${product.id}')" title="Tahrirlash">✏️</button>
                    <button class="action-btn action-btn--delete" onclick="confirmDelete('${product.id}')" title="O'chirish">🗑️</button>
                </div>
            </td>
        </tr>
    `;
}

function toggleEmptyState(isEmpty) {
    const emptyState = document.getElementById('emptyState');
    const tableWrapper = document.getElementById('tableWrapper');

    if (emptyState) emptyState.style.display = isEmpty ? 'flex' : 'none';
    if (tableWrapper) tableWrapper.style.display = isEmpty ? 'none' : 'block';
}

// ==========================================
// UPDATE STATS
// ==========================================

function updateStats() {
    const allProducts = window.KivoGym ? window.KivoGym.getProducts() : [];
    const allSales = window.KivoGym ? window.KivoGym.getSales() : [];

    // Total products
    const total = allProducts.length;

    // Low stock
    const lowStock = allProducts.filter(p => (p.quantity || 0) < 10).length;

    // Today's sales (bar type or any sale with amount)
    const todayStr = new Date().toDateString();
    const todaySalesAmount = allSales
        .filter(s => new Date(s.timestamp).toDateString() === todayStr)
        .reduce((sum, s) => sum + (s.amount || 0), 0);

    // Unique categories
    const categories = new Set(
        allProducts.map(p => (p.category || '').trim().toLowerCase()).filter(Boolean)
    );

    setStatValue('statTotal', total);
    setStatValue('statLowStock', lowStock);
    setStatValue('statTodaySales', formatNumber(todaySalesAmount));
    setStatValue('statCategories', categories.size);
}

function setStatValue(elementId, value) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = value;
}

// ==========================================
// FILTER PRODUCTS
// ==========================================

function filterProducts() {
    const term = document.getElementById('searchInput')
        ? document.getElementById('searchInput').value
        : '';
    loadProducts(term);
}

// ==========================================
// ADD MODAL
// ==========================================

function populateCategoryOptions() {
    const datalist = document.getElementById('categoryOptions');
    if (!datalist) return;

    let categories = new Set(['suv', 'protein', 'bar', 'aksessuar', 'ichimlik', 'oziq']);
    if (window.KivoGym) {
        const products = window.KivoGym.getProducts() || [];
        products.forEach(p => {
            if (p.category && p.category.trim()) {
                categories.add(p.category.trim());
            }
        });
    }
    datalist.innerHTML = Array.from(categories).sort().map(cat => `<option value="${escapeHtml(cat)}">`).join('');
}

function openAddModal() {
    InventoryState.editingId = null;
    InventoryState.pendingImageBase64 = null;

    // Reset form
    const form = document.getElementById('productForm');
    if (form) form.reset();

    // Reset image preview
    resetImagePreview();

    // Set modal labels
    setModalLabels('Mahsulot qo\'shish', 'Yangi mahsulotni omborga qo\'shing');

    // Clear hidden edit id
    const editIdInput = document.getElementById('editProductId');
    if (editIdInput) editIdInput.value = '';

    populateCategoryOptions();

    openModal('productModal');
}

// ==========================================
// EDIT MODAL
// ==========================================

function openEditModal(productId) {
    const products = window.KivoGym ? window.KivoGym.getProducts() : [];
    const product = products.find(p => p.id === productId);
    if (!product) {
        showNotification('Mahsulot topilmadi!', 'error');
        return;
    }

    InventoryState.editingId = productId;
    InventoryState.pendingImageBase64 = product.image || null;

    populateCategoryOptions();

    // Fill form fields
    setFieldValue('editProductId', productId);
    setFieldValue('productName', product.name || '');
    setFieldValue('productCategory', product.category || '');
    setFieldValue('productBarcode', product.barcode || '');
    setFieldValue('productQuantity', product.quantity || 0);
    setFieldValue('productUnit', product.unit || 'dona');
    setFieldValue('productPurchasePrice', product.purchasePrice || 0);
    setFieldValue('productPrice', product.price || 0);

    // Image preview
    if (product.image) {
        showImagePreview(product.image);
    } else {
        resetImagePreview();
    }

    setModalLabels('Mahsulotni tahrirlash', 'Mahsulot ma\'lumotlarini yangilang');

    openModal('productModal');
}

// ==========================================
// SAVE PRODUCT (ADD or UPDATE)
// ==========================================

async function saveProduct(event) {
    event.preventDefault();

    const name = getFieldValue('productName').trim();
    const category = getFieldValue('productCategory').trim();
    const barcode = getFieldValue('productBarcode').trim();
    const quantityRaw = getFieldValue('productQuantity');
    const unit = getFieldValue('productUnit');
    const purchasePriceRaw = getFieldValue('productPurchasePrice');
    const priceRaw = getFieldValue('productPrice');

    // Validation
    if (!name) {
        showNotification('Mahsulot nomini kiriting!', 'error');
        return;
    }
    const quantity = parseFloat(quantityRaw) || 0;
    const purchasePrice = parseFloat(purchasePriceRaw) || 0;
    const price = parseFloat(priceRaw) || 0;

    if (price <= 0) {
        showNotification('Sotish narxini kiriting!', 'error');
        return;
    }

    const productData = {
        name,
        category,
        barcode,
        quantity,
        unit,
        purchasePrice,   // buying price
        price,           // selling price
        image: InventoryState.pendingImageBase64 || null
    };

    if (InventoryState.editingId) {
        // Update existing
        if (window.KivoGym) {
            await window.KivoGym.updateProduct(InventoryState.editingId, productData);
        }
    } else {
        // Add new
        if (window.KivoGym) {
            await window.KivoGym.addProduct(productData);
        }
    }

    closeProductModal();
    loadProducts();
    updateStats();
}

// ==========================================
// DELETE PRODUCT
// ==========================================

function confirmDelete(productId) {
    const products = window.KivoGym ? window.KivoGym.getProducts() : [];
    const product = products.find(p => p.id === productId);

    InventoryState.pendingDeleteId = productId;

    const nameEl = document.getElementById('deleteProductName');
    if (nameEl) nameEl.textContent = product ? product.name : 'Mahsulot';

    openModal('deleteModal');
}

async function deleteProduct() {
    if (!InventoryState.pendingDeleteId) return;

    if (window.KivoGym) {
        await window.KivoGym.deleteProduct(InventoryState.pendingDeleteId);
    }

    InventoryState.pendingDeleteId = null;

    closeDeleteModal();
    loadProducts();
    updateStats();
}

// ==========================================
// IMAGE UPLOAD
// ==========================================

function handleImageUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
        showNotification('Rasm hajmi 5MB dan oshmasligi kerak!', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const base64 = e.target.result;
        InventoryState.pendingImageBase64 = base64;
        showImagePreview(base64);
    };
    reader.readAsDataURL(file);
}

function showImagePreview(src) {
    const preview = document.getElementById('imagePreview');
    const placeholder = document.getElementById('imagePlaceholder');
    if (preview) {
        preview.src = src;
        preview.style.display = 'block';
    }
    if (placeholder) placeholder.style.display = 'none';
}

function resetImagePreview() {
    const preview = document.getElementById('imagePreview');
    const placeholder = document.getElementById('imagePlaceholder');
    const fileInput = document.getElementById('imageInput');
    if (preview) {
        preview.src = '';
        preview.style.display = 'none';
    }
    if (placeholder) placeholder.style.display = 'flex';
    if (fileInput) fileInput.value = '';
    InventoryState.pendingImageBase64 = null;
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
    const capturedPhoto = canvas.toDataURL('image/jpeg', 0.85);
    InventoryState.pendingImageBase64 = capturedPhoto;
    showImagePreview(capturedPhoto);
    closeCameraModal();
}

// ==========================================
// MODAL HELPERS
// ==========================================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('open');
}

function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.classList.remove('open');
    InventoryState.editingId = null;
    InventoryState.pendingImageBase64 = null;
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    if (modal) modal.classList.remove('open');
    InventoryState.pendingDeleteId = null;
}

function setModalLabels(title, subtitle) {
    const titleEl = document.getElementById('modalTitle');
    const subtitleEl = document.getElementById('modalSubtitle');
    if (titleEl) titleEl.textContent = title;
    if (subtitleEl) subtitleEl.textContent = subtitle;
}

// ==========================================
// SIDEBAR TOGGLE (MOBILE)
// ==========================================

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function showNotification(message, type) {
    if (window.KivoGym && window.KivoGym.showNotification) {
        window.KivoGym.showNotification(message, type || 'info');
        return;
    }

    // Fallback
    const colors = {
        success: 'var(--color-success)',
        error: 'var(--color-error)',
        warning: 'var(--color-warning)',
        info: 'var(--color-info)'
    };
    const icons = {
        success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️'
    };
    const t = type || 'info';

    const el = document.createElement('div');
    el.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        background: ${colors[t] || colors.info};
        color: #000;
        padding: 12px 20px;
        border-radius: 10px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.4);
        z-index: 9999;
        font-weight: 600;
        font-size: 14px;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideInNotification 0.3s ease;
        max-width: 380px;
    `;
    el.innerHTML = `<span>${icons[t] || 'ℹ️'}</span><span>${message}</span>`;
    document.body.appendChild(el);

    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(20px)';
        el.style.transition = 'all 0.3s ease';
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, 3000);
}

// ==========================================
// UTILITY
// ==========================================

function formatNumber(num) {
    return Number(num).toLocaleString('uz-UZ');
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getFieldValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
}

function setFieldValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
}
