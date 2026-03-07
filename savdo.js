// ==========================================
// KIVO GYM - SAVDO (BAR/POS) PAGE
// ==========================================

// ==========================================
// STATE
// ==========================================

let cart = [];
let currentCategory = 'all';
let selectedCustomer = null;
let selectedPaymentMethod = 'cash';
let allProducts = [];
let lastSaleData = null;

// Category emoji map
const CATEGORY_EMOJI = {
    suv: '💧',
    protein: '💪',
    bar: '🍫',
    aksessuar: '🎽',
    ichimlik: '🥤',
    oziq: '🥗',
    default: '🛍️'
};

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
    setHeaderDate();
    renderCart();
    onAppReady(loadProducts);
});

// ==========================================
// TIMER & DATE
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

function setHeaderDate() {
    const el = document.getElementById('headerDate');
    if (!el) return;
    const now = new Date();
    const dateStr = now.toLocaleDateString('uz-UZ', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    el.textContent = dateStr;
}

// ==========================================
// PRODUCT LOADING & RENDERING
// ==========================================

function loadProducts() {
    // Guard: app.js must be loaded first
    if (!window.KivoGym) {
        console.warn('KivoGym API not available');
        allProducts = [];
        renderProducts();
        return;
    }

    allProducts = window.KivoGym.getProducts() || [];
    renderProducts();
}

function renderProducts() {
    const grid = document.getElementById('productGrid');
    const emptyState = document.getElementById('posEmptyState');
    if (!grid) return;

    // Filter by category
    const filtered = currentCategory === 'all'
        ? allProducts
        : allProducts.filter(p =>
            (p.category || '').toLowerCase() === currentCategory.toLowerCase()
        );

    // Update category tab active state
    document.querySelectorAll('.cat-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.cat === currentCategory);
    });

    // No products at all
    if (allProducts.length === 0) {
        grid.innerHTML = '';
        grid.style.display = 'none';
        if (emptyState) emptyState.style.display = 'flex';
        return;
    }

    // Products exist but none in this category
    if (filtered.length === 0) {
        grid.innerHTML = `
            <div style="
                grid-column: 1 / -1;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 60px 20px;
                gap: 10px;
                color: var(--color-text-tertiary);
                text-align: center;
            ">
                <span style="font-size: 3rem; opacity: 0.3;">🔍</span>
                <p style="font-size: 14px;">Bu toifada mahsulot topilmadi</p>
            </div>
        `;
        grid.style.display = 'grid';
        if (emptyState) emptyState.style.display = 'none';
        return;
    }

    grid.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';

    grid.innerHTML = filtered.map(product => buildProductCard(product)).join('');
}

function buildProductCard(product) {
    const emoji = CATEGORY_EMOJI[product.category] || CATEGORY_EMOJI.default;
    const imageHtml = product.image
        ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">`
        : emoji;

    const price = formatPrice(product.price || 0);
    const inStock = (product.quantity || 0) > 0;
    const stockCls = (product.quantity || 0) <= 5 && inStock ? 'low' : '';
    const stockTxt = !inStock
        ? 'Tugagan'
        : (product.quantity || 0) <= 5
            ? `Qoldi: ${product.quantity} ${product.unit || 'dona'}`
            : `${product.quantity} ${product.unit || 'dona'}`;

    return `
        <div class="product-card ${!inStock ? 'out-of-stock' : ''}" onclick="addToCart('${product.id}')">
            <div class="product-image">${imageHtml}</div>
            <div class="product-name">${escapeHtml(product.name)}</div>
            <div class="product-stock ${stockCls}">${stockTxt}</div>
            <div class="product-price">${price}</div>
            <button class="product-add-btn" onclick="event.stopPropagation(); addToCart('${product.id}')">
                ➕ Qo'shish
            </button>
        </div>
    `;
}

// ==========================================
// CATEGORY FILTER
// ==========================================

function setCategory(cat) {
    currentCategory = cat;
    renderProducts();
}

// ==========================================
// CART MANAGEMENT
// ==========================================

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.productId === productId);

    if (existing) {
        // Check stock limit
        if ((product.quantity || 0) > 0 && existing.qty >= product.quantity) {
            showNotification(`Omborda faqat ${product.quantity} ta mavjud!`, 'warning');
            return;
        }
        existing.qty += 1;
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: product.price || 0,
            category: product.category || '',
            qty: 1,
            maxQty: product.quantity || 0
        });
    }

    renderCart();
    showNotification(`${product.name} savatchaga qo'shildi`, 'success');
}

function removeFromCart(productId) {
    const index = cart.findIndex(item => item.productId === productId);
    if (index === -1) return;

    if (cart[index].qty > 1) {
        cart[index].qty -= 1;
    } else {
        cart.splice(index, 1);
    }

    renderCart();
}

function clearCart() {
    if (cart.length === 0) return;
    cart = [];
    selectedCustomer = null;

    const phoneInput = document.getElementById('customerPhone');
    if (phoneInput) phoneInput.value = '';

    const customerResult = document.getElementById('customerResult');
    if (customerResult) customerResult.style.display = 'none';

    renderCart();
    showNotification('Savatcha tozalandi', 'info');
}

// ==========================================
// CART RENDERING
// ==========================================

function renderCart() {
    const cartItemsEl = document.getElementById('cartItems');
    const cartEmpty = document.getElementById('cartEmpty');
    if (!cartItemsEl) return;

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = getDiscount(subtotal);
    const total = subtotal - discount;

    // Render items
    if (cart.length === 0) {
        cartItemsEl.innerHTML = `
            <div class="cart-empty" id="cartEmpty">
                <span>🛒</span>
                <p>Savatcha bo'sh</p>
                <p class="cart-empty-hint">Mahsulot qo'shish uchun chapdan tanlang</p>
            </div>
        `;
    } else {
        cartItemsEl.innerHTML = cart.map(item => buildCartItem(item)).join('');
    }

    // Update totals
    const subtotalEl = document.getElementById('cartSubtotal');
    const totalEl = document.getElementById('cartTotal');
    const discountEl = document.getElementById('cartDiscount');
    const discountRow = document.getElementById('discountRow');

    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
    if (totalEl) totalEl.textContent = formatPrice(total);

    if (discountRow && discountEl) {
        if (discount > 0) {
            discountRow.style.display = 'flex';
            discountEl.textContent = `-${formatPrice(discount)}`;
        } else {
            discountRow.style.display = 'none';
        }
    }

    // Enable/disable complete button
    const completeBtn = document.getElementById('completeSaleBtn');
    if (completeBtn) {
        completeBtn.disabled = cart.length === 0;
    }
}

function buildCartItem(item) {
    const emoji = CATEGORY_EMOJI[item.category] || CATEGORY_EMOJI.default;
    const lineTotal = formatPrice(item.price * item.qty);
    const unitPrice = formatPrice(item.price);

    return `
        <div class="cart-item" id="cart-item-${item.productId}">
            <div class="cart-item-emoji">${emoji}</div>
            <div class="cart-item-info">
                <div class="cart-item-name">${escapeHtml(item.name)}</div>
                <div class="cart-item-price">${unitPrice} / dona</div>
            </div>
            <div class="cart-item-controls">
                <button
                    class="qty-btn remove"
                    onclick="removeFromCart('${item.productId}')"
                    title="Kamaytirish"
                >−</button>
                <span class="qty-value">${item.qty}</span>
                <button
                    class="qty-btn"
                    onclick="addToCart('${item.productId}')"
                    title="Ko'paytirish"
                >+</button>
            </div>
            <div class="cart-item-total">${lineTotal}</div>
        </div>
    `;
}

// ==========================================
// DISCOUNT LOGIC
// ==========================================

function getDiscount(subtotal) {
    // Give discount if a customer is selected and has a balance/loyalty discount
    if (!selectedCustomer) return 0;

    // 5% discount for identified customers
    const discountPct = selectedCustomer.discountPct || 0;
    if (discountPct > 0) {
        return Math.round(subtotal * discountPct / 100);
    }
    return 0;
}

// ==========================================
// CUSTOMER SEARCH
// ==========================================

function searchCustomer(query) {
    const resultEl = document.getElementById('customerResult');
    if (!resultEl) return;

    const cleaned = (query || '').toLowerCase().trim();

    if (cleaned.length < 2) {
        resultEl.style.display = 'none';
        if (!selectedCustomer) {
            renderCart();
        }
        return;
    }

    if (!window.KivoGym) {
        resultEl.style.display = 'none';
        return;
    }

    const customers = window.KivoGym.getCustomers() || [];
    const foundCustomers = customers.filter(c => {
        const phoneStr = (c.phone || '').replace(/\D/g, '');
        const queryNum = cleaned.replace(/\D/g, '');
        const phoneMatch = queryNum.length >= 2 && phoneStr.includes(queryNum);
        const nameMatch = cleaned.length >= 2 && `${c.firstName || ''} ${c.familyName || ''}`.toLowerCase().includes(cleaned);
        return phoneMatch || nameMatch;
    }).slice(0, 5); // top 5 matches

    if (foundCustomers.length > 0) {
        resultEl.className = 'customer-result list';
        resultEl.style.padding = '0';
        resultEl.innerHTML = foundCustomers.map(found => {
            const discountBadge = found.discountPct
                ? `<span style="color: var(--color-primary); font-weight: 700; font-size: 11px; margin-left: 6px;">${found.discountPct}% chegirma</span>`
                : '';
            return `
                <div class="customer-result-item" onclick="selectCustomerForSale('${found.id}')" style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; transition: background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='transparent'">
                    <div class="customer-result-name" style="font-weight: 600;">👤 ${escapeHtml(found.name || found.firstName || 'Mijoz')}</div>
                    <div class="customer-result-info" style="font-size: 12px; color: var(--color-text-secondary);">${escapeHtml(found.phone)} ${discountBadge}</div>
                </div>
            `;
        }).join('');
        resultEl.style.display = 'block';
    } else {
        resultEl.className = 'customer-result not-found';
        resultEl.style.padding = '12px';
        resultEl.innerHTML = `<span>❌ Mijoz topilmadi: ${escapeHtml(cleaned)}</span>`;
        resultEl.style.display = 'block';
    }
}

function selectCustomerForSale(customerId) {
    const customers = window.KivoGym.getCustomers() || [];
    const found = customers.find(c => String(c.id) === String(customerId));
    if (found) {
        selectedCustomer = found;
        const resultEl = document.getElementById('customerResult');
        const phoneInput = document.getElementById('customerPhone');

        const discountBadge = found.discountPct
            ? `<span style="color: var(--color-primary); font-weight: 700;">${found.discountPct}% chegirma</span>`
            : '';

        if (phoneInput) {
            phoneInput.value = `${found.firstName || ''} (${found.phone})`;
        }

        resultEl.className = 'customer-result found';
        resultEl.style.padding = '0';
        resultEl.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: rgba(0,255,136,0.05); border: 1px solid rgba(0,255,136,0.2); border-radius: inherit;">
                <div>
                    <div class="customer-result-name" style="color: var(--color-primary);">✅ ${escapeHtml(found.name || found.firstName || 'Mijoz')}</div>
                    <div class="customer-result-info">${escapeHtml(found.phone)} ${discountBadge}</div>
                </div>
                <button onclick="clearCustomerSelection(event)" style="background: none; border: none; color: var(--color-error); cursor: pointer; font-size: 16px; padding: 4px;" title="Mijozni o'chirish">✕</button>
            </div>
        `;
        resultEl.style.display = 'block';

        renderCart();
    }
}

function clearCustomerSelection(e) {
    if (e) e.stopPropagation();
    selectedCustomer = null;
    const phoneInput = document.getElementById('customerPhone');
    if (phoneInput) phoneInput.value = '';
    const resultEl = document.getElementById('customerResult');
    if (resultEl) resultEl.style.display = 'none';
    renderCart();
}

// ==========================================
// PAYMENT METHOD SELECTION
// ==========================================

function selectPayment(method) {
    selectedPaymentMethod = method;

    const cashBtn = document.getElementById('payCashBtn');
    const cardBtn = document.getElementById('payCardBtn');

    if (cashBtn) cashBtn.classList.toggle('active', method === 'cash');
    if (cardBtn) cardBtn.classList.toggle('active', method === 'card');
}

// ==========================================
// SALE CONFIRMATION MODAL
// ==========================================

function openSaleConfirm() {
    if (cart.length === 0) {
        showNotification('Savatcha bo\'sh!', 'warning');
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = getDiscount(subtotal);
    const total = subtotal - discount;

    // Build confirm items HTML
    const itemsHtml = cart.map(item => `
        <div class="confirm-item-row">
            <span class="confirm-item-name">${escapeHtml(item.name)}</span>
            <span class="confirm-item-qty">${item.qty} × ${formatPrice(item.price)}</span>
            <span class="confirm-item-sum">${formatPrice(item.price * item.qty)}</span>
        </div>
    `).join('');

    const confirmItems = document.getElementById('confirmItems');
    if (confirmItems) confirmItems.innerHTML = itemsHtml;

    // Totals
    const confirmSubtotal = document.getElementById('confirmSubtotal');
    const confirmTotal = document.getElementById('confirmTotal');
    const confirmDiscRow = document.getElementById('confirmDiscountRow');
    const confirmDiscount = document.getElementById('confirmDiscount');

    if (confirmSubtotal) confirmSubtotal.textContent = formatPrice(subtotal);
    if (confirmTotal) confirmTotal.textContent = formatPrice(total);

    if (confirmDiscRow && confirmDiscount) {
        if (discount > 0) {
            confirmDiscRow.style.display = 'flex';
            confirmDiscount.textContent = `-${formatPrice(discount)}`;
        } else {
            confirmDiscRow.style.display = 'none';
        }
    }

    // Payment method label
    const payMethodEl = document.getElementById('confirmPayMethod');
    if (payMethodEl) {
        payMethodEl.textContent = selectedPaymentMethod === 'cash'
            ? '💵 Naqd pul'
            : '💳 Plastik karta';
    }

    // Show modal
    const modal = document.getElementById('saleConfirmModal');
    if (modal) modal.style.display = 'flex';
}

function closeSaleConfirm() {
    const modal = document.getElementById('saleConfirmModal');
    if (modal) modal.style.display = 'none';
}

// ==========================================
// COMPLETE SALE
// ==========================================

function completeSale() {
    if (!window.KivoGym) {
        showNotification('Tizim xatosi! app.js yuklanmagan.', 'error');
        return;
    }

    if (cart.length === 0) {
        showNotification('Savatcha bo\'sh!', 'warning');
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = getDiscount(subtotal);
    const total = subtotal - discount;
    const now = new Date();

    // Record each cart item as a sale entry
    cart.forEach(item => {
        window.KivoGym.recordSale({
            type: 'bar',
            productId: item.productId,
            productName: item.name,
            qty: item.qty,
            unitPrice: item.price,
            amount: item.price * item.qty,
            paymentMethod: selectedPaymentMethod,
            customerId: selectedCustomer ? selectedCustomer.id : null,
            customerName: selectedCustomer
                ? (selectedCustomer.name || selectedCustomer.firstName || '')
                : null,
            discount: discount > 0 ? Math.round(discount * (item.price * item.qty / subtotal)) : 0,
            date: now.toISOString()
        });

        // Immediately update local allProducts so the card re-renders now
        const localProduct = allProducts.find(p => p.id === item.productId);
        if (localProduct) {
            localProduct.quantity = Math.max(0, (Number(localProduct.quantity) || 0) - Number(item.qty));
        }
    });

    // Save for receipt
    lastSaleData = {
        items: [...cart],
        subtotal: subtotal,
        discount: discount,
        total: total,
        paymentMethod: selectedPaymentMethod,
        customerName: selectedCustomer ? (selectedCustomer.name || selectedCustomer.firstName || '') : null,
        date: now
    };

    // Check for e-receipt
    const eReceiptToggle = document.getElementById('eReceiptToggle');
    if (eReceiptToggle && eReceiptToggle.checked) {
        if (selectedCustomer && selectedCustomer.email) {
            showNotification(`Elektron chek ${selectedCustomer.email} manziliga yuborildi!`, 'success');
        } else if (selectedCustomer) {
            showNotification('Mijoz email manzili yo\'q, chek yuborilmadi.', 'warning');
        } else {
            showNotification('Mijoz tanlanmagan, chek yuborilmadi.', 'warning');
        }
    }

    // Close confirmation modal
    closeSaleConfirm();

    // Show success modal
    showSuccessModal(total);

    // Reset cart state
    cart = [];
    selectedCustomer = null;
    selectedPaymentMethod = 'cash';

    const phoneInput = document.getElementById('customerPhone');
    if (phoneInput) phoneInput.value = '';

    const customerResult = document.getElementById('customerResult');
    if (customerResult) customerResult.style.display = 'none';

    // Reset payment buttons
    selectPayment('cash');

    renderCart();

    // Reload products to reflect updated stock
    loadProducts();
}

// ==========================================
// SUCCESS MODAL
// ==========================================

function showSuccessModal(total) {
    const modal = document.getElementById('saleSuccessModal');
    const amountEl = document.getElementById('successAmount');
    const messageEl = document.getElementById('successMessage');

    if (amountEl) amountEl.textContent = formatPrice(total);
    if (messageEl) {
        const method = selectedPaymentMethod === 'cash' ? 'naqd pul' : 'plastik karta';
        messageEl.textContent = `${method.charAt(0).toUpperCase() + method.slice(1)} orqali savdo muvaffaqiyatli yakunlandi.`;
    }

    if (modal) modal.style.display = 'flex';
}

function closeSuccessModal() {
    const modal = document.getElementById('saleSuccessModal');
    if (modal) modal.style.display = 'none';
}

function printReceipt() {
    if (!lastSaleData) {
        showNotification("Chek chiqarish uchun ma'lumot topilmadi!", 'error');
        return;
    }

    const d = lastSaleData.date;
    const dateEl = document.getElementById('receiptDate');
    if (dateEl) {
        dateEl.textContent = d.toLocaleDateString('uz-UZ') + ' ' + d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
    }

    const tbody = document.getElementById('receiptItems');
    if (tbody) {
        tbody.innerHTML = lastSaleData.items.map(item => `
            <tr>
                <td style="padding: 4px 0; border-bottom: 1px dashed #ddd;">${escapeHtml(item.name)}</td>
                <td style="padding: 4px 0; text-align: center; border-bottom: 1px dashed #ddd;">${item.qty}</td>
                <td style="padding: 4px 0; text-align: right; border-bottom: 1px dashed #ddd;">${formatPrice(item.price * item.qty)}</td>
            </tr>
        `).join('');
    }

    const totalEl = document.getElementById('receiptTotal');
    if (totalEl) totalEl.textContent = formatPrice(lastSaleData.total);

    const methodEl = document.getElementById('receiptMethod');
    if (methodEl) methodEl.textContent = lastSaleData.paymentMethod === 'cash' ? 'Naqd' : 'Karta';

    const custRow = document.getElementById('receiptCustomerRow');
    if (lastSaleData.customerName) {
        document.getElementById('receiptCustomer').textContent = escapeHtml(lastSaleData.customerName);
        if (custRow) custRow.style.display = 'flex';
    } else {
        if (custRow) custRow.style.display = 'none';
    }

    closeSuccessModal();

    // Trigger print dialog
    setTimeout(() => {
        window.print();
    }, 150);
}

function startNewSale() {
    closeSuccessModal();
    renderCart();
}

// ==========================================
// SIDEBAR TOGGLE (mobile)
// ==========================================

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function showNotification(message, type = 'info') {
    // Use global KivoGym notification if available
    if (window.KivoGym && window.KivoGym.showNotification) {
        window.KivoGym.showNotification(message, type);
        return;
    }

    // Fallback inline notification
    const colors = {
        success: 'var(--color-success)',
        error: 'var(--color-error)',
        warning: 'var(--color-warning)',
        info: 'var(--color-info)'
    };
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        background: ${colors[type] || colors.info};
        color: var(--color-bg-primary);
        padding: 14px 20px;
        border-radius: var(--radius-lg);
        box-shadow: 0 10px 40px rgba(0,0,0,0.4);
        z-index: 9999;
        font-weight: 600;
        font-size: 14px;
        font-family: var(--font-family);
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 360px;
        animation: slideInNotification 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    notification.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.transition = 'all 0.3s ease-in';
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(20px)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// ==========================================
// UTILITY
// ==========================================

function formatPrice(amount) {
    const num = Math.round(Number(amount) || 0);
    return `${num.toLocaleString('uz-UZ')} UZS`;
}

function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
