// Cart management module
// Global cart state (declared in ui.js)

// Global cart review modal function
window.showCartReviewModal = function() {
    console.log('showCartReviewModal called from global scope');
    const cartData = localStorage.getItem('cart');
    console.log('cartData:', cartData);
    if (!cartData) {
        console.log('No cart data found, showing alert');
        alert('Your cart is empty. Please add some items before reviewing.');
        return;
    }

    const cart = JSON.parse(cartData);
    console.log('Parsed cart:', cart);

    // Create review modal content
    let modalHtml = `
        <div id="cartReviewModal" class="cart-review-modal-overlay">
            <div class="cart-review-modal-content">
                <div class="cart-review-modal-header">
                    <h2><i class="fas fa-clipboard-list"></i> Review Your Cart</h2>
                    <button class="close-modal-btn" onclick="closeCartReviewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="cart-review-modal-body">
                    <div class="cart-items-review">
    `;

    cart.items.forEach((item, index) => {
        modalHtml += `
            <div class="cart-review-item" data-index="${index}">
                <div class="item-info">
                    <h4>${item.name}</h4>
                    <p><strong>SKU:</strong> ${item.sku}</p>
                    <p><strong>Price:</strong> $${item.price.toFixed(2)}</p>
                </div>
                <div class="item-controls">
                    <div class="quantity-controls">
                        <button class="quantity-btn" onclick="changeReviewQuantity(${index}, -1)">-</button>
                        <span class="quantity-display" id="review-qty-${index}">${item.quantity}</span>
                        <button class="quantity-btn" onclick="changeReviewQuantity(${index}, 1)">+</button>
                    </div>
                    <div class="item-total">
                        <strong>Total: $${(item.price * item.quantity).toFixed(2)}</strong>
                    </div>
                </div>
            </div>
        `;
    });

    modalHtml += `
                    </div>
                    <div class="cart-review-summary">
                        <div class="summary-row">
                            <span>Total Items:</span>
                            <span id="review-total-items">${cart.totalItems}</span>
                        </div>
                        <div class="summary-row">
                            <span>Total Value:</span>
                            <span id="review-total-value">$${cart.totalValue.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
                <div class="cart-review-modal-footer">
                    <button class="btn btn-secondary" onclick="continueShopping()">
                        <i class="fas fa-arrow-left"></i>
                        Continue Shopping
                    </button>
                    <button class="btn btn-primary" onclick="proceedToCheckout()">
                        <i class="fas fa-credit-card"></i>
                        Proceed to Checkout
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add modal to page
    console.log('Adding modal to page');
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Show modal with animation
    setTimeout(() => {
        console.log('Showing modal with animation');
        const modal = document.getElementById('cartReviewModal');
        console.log('Modal element:', modal);
        if (modal) {
            modal.classList.add('show');
            console.log('Modal show class added');
        } else {
            console.error('Modal element not found!');
        }
    }, 10);
};

// Global helper functions for modal
window.closeCartReviewModal = function() {
    const modal = document.getElementById('cartReviewModal');
    modal.classList.remove('show');
    setTimeout(() => {
        modal.remove();
    }, 300);
};

window.changeReviewQuantity = function(index, change) {
    const cartData = localStorage.getItem('cart');
    if (!cartData) return;

    const cart = JSON.parse(cartData);
    const item = cart.items[index];

    if (!item) return;

    // Update quantity (minimum 1)
    item.quantity = Math.max(1, item.quantity + change);
    item.total = item.price * item.quantity;

    // Update display
    document.getElementById(`review-qty-${index}`).textContent = item.quantity;
    document.querySelector(`[data-index="${index}"] .item-total strong`).textContent = `Total: $${item.total.toFixed(2)}`;

    // Update cart totals
    updateCartReviewTotals(cart);
};

window.updateCartReviewTotals = function(cart) {
    cart.totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    cart.totalValue = cart.items.reduce((sum, item) => sum + item.total, 0);

    document.getElementById('review-total-items').textContent = cart.totalItems;
    document.getElementById('review-total-value').textContent = `$${cart.totalValue.toFixed(2)}`;

    // Save updated cart to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
};

window.proceedToCheckout = function() {
    console.log('proceedToCheckout called');
    // Save updated cart
    const cartData = localStorage.getItem('cart');
    if (cartData) {
        localStorage.setItem('cart', cartData); // Ensure it's saved
    }

    // Close modal and redirect to checkout
    closeCartReviewModal();
    setTimeout(() => {
        console.log('Redirecting to checkout.html');
        window.location.href = 'checkout.html';
    }, 300);
};

window.continueShopping = function() {
    closeCartReviewModal();
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
};

// Page-specific purchase items function
window.purchaseItems = function() {
    console.log('purchaseItems called, pathname:', window.location.pathname, 'href:', window.location.href);
    // If on cart page, proceed directly to purchase
    if (window.location.pathname.includes('cart.html') || window.location.href.includes('cart.html')) {
        console.log('On cart page, calling finalizePurchase directly');
        finalizePurchase();
        return;
    }
    // If on index/catalog page, redirect to cart for review
    if (window.location.pathname.includes('index.html') || window.location.pathname === '/' || window.location.href.includes('index.html')) {
        console.log('On index page, redirecting to cart for review');
        window.location.href = 'cart.html';
        return;
    }

    // Check if there are items selected
    if (cartItems === 0) {
        // Show status message about selecting items
        const statusDiv = $('#status');
        statusDiv.removeClass('alert-error alert-success alert-warning').addClass('alert-warning').html(`
            <i class="fas fa-exclamation-triangle"></i>
            No items selected. Please select quantities for products you want to order.
        `).show();
        return;
    }

    // Collect all items in current selection
    const orderItems = [];

    // Loop through all variant cards to collect selected items
    $('.variant-mini-card').each(function() {
        const card = $(this);
        const qty = parseInt(card.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantId = card.data('variant-id');
            const variantName = card.find('.variant-mini-name').text();
            const variantSku = card.data('sku');
            const priceText = card.find('.variant-mini-price').text();
            const price = parseFloat(priceText.replace('$', ''));

            orderItems.push({
                variantId: variantId,
                name: variantName,
                sku: variantSku,
                price: price,
                quantity: qty,
                total: price * qty
            });
        }
    });

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = orderItems.reduce((sum, item) => sum + item.total, 0);

    // Show loading state
    showStatus('Placing your order...', 'info');

    // Prepare Shopify draft order format
    const draftOrderData = {
        draft_order: {
            line_items: orderItems.map(item => ({
                variant_id: parseInt(item.variantId), // Use the correct variant ID
                quantity: item.quantity
            })),
            applied_discount: {
                description: "Wholesale Discount",
                value_type: "percentage",
                value: "5.0",
                title: "WS5"
            },
            customer: {
                id: parseInt(companyCode) || companyCode
            },
            use_customer_default_address: true
        }
    };

    // Send order to webhook
    $.ajax({
        url: 'https://n8n.srv1088673.hstgr.cloud/webhook/Post_draft_order',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(draftOrderData),
        success: function(response) {
            console.log('Order placed successfully:', response);

            // Save order details to localStorage for confirmation page
            const orderData = {
                orderId: response.order_id || 'Processing...',
                companyId: companyCode,
                items: orderItems,
                totalItems: totalItems,
                totalValue: totalValue,
                timestamp: new Date().toISOString(),
                status: 'confirmed'
            };
            localStorage.setItem('lastOrder', JSON.stringify(orderData));

            // Show success message
            showStatus(`✅ Order placed successfully! Order ID: ${response.order_id || 'Processing...'}`, 'success');

            // Reset cart after successful order
            cartItems = 0;
            cartValue = 0;
            $('.quantity-badge').text('0');
            updateFloatingPurchase();

            // Redirect to order confirmation page after a delay
            setTimeout(() => {
                window.location.href = 'order-confirmation.html';
            }, 2000);
        },
        error: function(xhr, status, error) {
            console.error('Order placement failed:', status, error);

            let errorMessage = 'Failed to place order. ';
            if (xhr.responseText) {
                try {
                    const errorData = JSON.parse(xhr.responseText);
                    errorMessage += errorData.message || errorData.error || xhr.responseText;
                } catch (e) {
                    errorMessage += xhr.responseText;
                }
            } else {
                errorMessage += 'Please try again or contact support.';
            }

            showStatus(errorMessage, 'error');
        }
    });
};

// Quantity change function with haptic feedback
window.changeQuantity = function(variantId, change) {
    const variantCard = $(`.variant-mini-card[data-variant-id="${variantId}"]`);
    const availableQty = parseInt(variantCard.data('quantity')) || 0;

    // Check if out of stock
    if (availableQty <= 0) {
        showStatus('This item is out of stock', 'warning');
        return;
    }

    const qtyElement = $(`#cart-${variantId} .quantity-badge`);
    let currentQty = parseInt(qtyElement.text()) || 0;
    const previousQty = currentQty;
    currentQty = Math.max(0, currentQty + change);

    // Validate against available quantity
    if (currentQty > availableQty) {
        showStatus(`Cannot add more than ${availableQty} items (available quantity)`, 'warning');
        return;
    }

    qtyElement.text(currentQty);
    qtyElement.toggle(currentQty > 0);

    // Update button states based on quantity limits
    const plusBtn = variantCard.find('.quantity-btn:last-child');
    const minusBtn = variantCard.find('.quantity-btn:first-child');

    if (currentQty >= availableQty) {
        plusBtn.prop('disabled', true).addClass('disabled');
    } else {
        plusBtn.prop('disabled', false).removeClass('disabled');
    }

    if (currentQty <= 0) {
        minusBtn.prop('disabled', true).addClass('disabled');
    } else {
        minusBtn.prop('disabled', false).removeClass('disabled');
    }

    // Visual feedback for mobile
    const btn = event.target;
    $(btn).addClass('tapped');
    setTimeout(() => $(btn).removeClass('tapped'), 150);

    // Haptic feedback simulation for mobile
    if ('vibrate' in navigator && window.innerWidth <= 768) {
        navigator.vibrate(50);
    }

    // Update cart totals
    const priceText = variantCard.find('.variant-mini-price').text();
    const price = parseFloat(priceText.replace('$', '')) || 0;

    // Adjust cart totals based on quantity change
    const qtyDifference = currentQty - previousQty;
    cartItems += qtyDifference;
    cartValue += (price * qtyDifference);

    // Ensure cart value doesn't go negative
    cartValue = Math.max(0, cartValue);
    cartItems = Math.max(0, cartItems);

    // Save cart data to localStorage for persistence
    saveCartToLocalStorage();

    updateFloatingPurchase();

    // User feedback removed - no longer needed

    // Update button state
    updateCommonBuyButton(variantId.split('-')[0]);

    // Update quantity button states
    updateQuantityButtonStates(variantId);
};

// Function to update quantity button states
function updateQuantityButtonStates(variantId) {
    const variantCard = $(`.variant-mini-card[data-variant-id="${variantId}"]`);
    const availableQty = parseInt(variantCard.data('quantity')) || 0;
    const currentQty = parseInt($(`#cart-${variantId} .quantity-badge`).text()) || 0;

    const plusBtn = variantCard.find('.quantity-btn:last-child');
    const minusBtn = variantCard.find('.quantity-btn:first-child');

    if (currentQty >= availableQty || availableQty <= 0) {
        plusBtn.prop('disabled', true).addClass('disabled');
    } else {
        plusBtn.prop('disabled', false).removeClass('disabled');
    }

    if (currentQty <= 0) {
        minusBtn.prop('disabled', true).addClass('disabled');
    } else {
        minusBtn.prop('disabled', false).removeClass('disabled');
    }
}

// Update common buy button state
function updateCommonBuyButton(productId) {
    const productCard = $(`.product-card:has(.variant-mini-card[data-variant-id*="${productId}"])`);
    const totalQty = productCard.find('.quantity-badge').toArray()
        .reduce((sum, el) => sum + (parseInt($(el).text()) || 0), 0);

    const buyBtn = productCard.find('.common-buy-btn');
    buyBtn.prop('disabled', totalQty === 0);
    buyBtn.text(totalQty === 0 ? 'Add to Order' : `Add ${totalQty} to Order`);
}

// Save current cart state to localStorage
function saveCartToLocalStorage() {
    console.log('saveCartToLocalStorage called, cartItems:', cartItems, 'cartValue:', cartValue);
    if (cartItems === 0) {
        console.log('Cart is empty, removing from localStorage');
        localStorage.removeItem('cart');
        return;
    }

    // Collect all items in current selection
    const orderItems = [];

    // Loop through all variant cards to collect selected items
    $('.variant-mini-card').each(function() {
        const card = $(this);
        const qty = parseInt(card.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantId = card.data('variant-id');
            const variantName = card.find('.variant-mini-name').text();
            const variantSku = card.data('sku');
            const priceText = card.find('.variant-mini-price').text();
            const price = parseFloat(priceText.replace('$', ''));

            orderItems.push({
                variantId: variantId,
                name: variantName,
                sku: variantSku,
                price: price,
                quantity: qty,
                total: price * qty
            });
        }
    });

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = orderItems.reduce((sum, item) => sum + item.total, 0);

    // Save cart to localStorage
    const cartData = {
        companyId: companyCode || $('#companyId').val(),
        items: orderItems,
        totalItems: totalItems,
        totalValue: totalValue
    };
    console.log('Saving cart data to localStorage:', cartData);
    localStorage.setItem('cart', JSON.stringify(cartData));
}

// Update navigation buy button display
function updateFloatingPurchase() {
    const navCartBadge = $('#navCartBadge');
    const navCartTotal = $('#navCartTotal');
    const floatingCartBadge = $('#floatingCartBadge');
    const floatingCartTotal = $('#floatingCartTotal');

    navCartBadge.text(cartItems);
    navCartTotal.text(`$${cartValue.toFixed(2)}`);
    floatingCartBadge.text(cartItems);
    floatingCartTotal.text(`$${cartValue.toFixed(2)}`);

    // Show/hide badge based on cart items
    if (cartItems > 0) {
        navCartBadge.show();
        floatingCartBadge.show();
        // Hide hint once user has items in cart
        $('#mobileHint').fadeOut();
    } else {
        navCartBadge.hide();
        floatingCartBadge.hide();

        // Show hint for first-time users on mobile
        if (window.innerWidth <= 768 && !localStorage.getItem('mobileHintShown')) {
            setTimeout(() => {
                $('#mobileHint').fadeIn();
                localStorage.setItem('mobileHintShown', 'true');
            }, 2000);
        }
    }
}

// Go to cart page
window.goToCart = function() {
    console.log('goToCart called, cartItems:', cartItems, 'cartValue:', cartValue);
    if (cartItems === 0) {
        console.log('No items selected, showing warning');
        showStatus('No items selected. Please select quantities for products you want to order.', 'warning');
        return;
    }

    // Collect all items in current selection
    const orderItems = [];

    // Loop through all variant cards to collect selected items
    $('.variant-mini-card').each(function() {
        const card = $(this);
        const qty = parseInt(card.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantId = card.data('variant-id');
            const variantName = card.find('.variant-mini-name').text();
            const variantSku = card.data('sku');
            const priceText = card.find('.variant-mini-price').text();
            const price = parseFloat(priceText.replace('$', ''));

            orderItems.push({
                variantId: variantId,
                name: variantName,
                sku: variantSku,
                price: price,
                quantity: qty,
                total: price * qty
            });
        }
    });

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = orderItems.reduce((sum, item) => sum + item.total, 0);

    // Save cart to localStorage
    const cartData = {
        companyId: companyCode || $('#companyId').val(),
        items: orderItems,
        totalItems: totalItems,
        totalValue: totalValue
    };
    localStorage.setItem('cart', JSON.stringify(cartData));

    // Redirect to cart page
    window.location.href = 'cart.html';
};

// Add all selected items to order
window.addAllToOrder = function() {
    if (cartItems === 0) {
        showStatus('No items selected. Please select quantities for products you want to order.', 'warning');
        return;
    }

    // Collect all items in current selection
    const orderItems = [];

    // Loop through all variant cards to collect selected items
    $('.variant-mini-card').each(function() {
        const card = $(this);
        const qty = parseInt(card.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantId = card.data('variant-id');
            const variantName = card.find('.variant-mini-name').text();
            const variantSku = card.data('sku');
            const priceText = card.find('.variant-mini-price').text();
            const price = parseFloat(priceText.replace('$', ''));

            orderItems.push({
                variantId: variantId,
                name: variantName,
                sku: variantSku,
                price: price,
                quantity: qty,
                total: price * qty
            });
        }
    });

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = orderItems.reduce((sum, item) => sum + item.total, 0);

    // Add to cart (accumulate)
    cartItems += totalItems;
    cartValue += totalValue;

    updateFloatingPurchase();

    // Reset quantities after adding to order
    $('.quantity-badge').text('0');

    showStatus(`Added ${totalItems} items (${totalValue.toFixed(2)}) to your order!`, 'success');

    console.log('Added to order:', {
        items: orderItems,
        totalItems,
        totalValue,
        cartTotalItems: cartItems,
        cartTotalValue: cartValue
    });
};

// Finalize order function
window.finalizeOrder = function() {
    if (cartItems === 0) {
        showStatus('Your cart is empty. Please add some items to your order.', 'warning');
        return;
    }

    const companyId = companyCode || $('#companyId').val().trim();

    if (!companyId) {
        showStatus('Company ID is required to place an order.', 'error');
        return;
    }

    // Collect all items in cart
    const orderDetails = {
        companyId: companyId,
        totalItems: cartItems,
        totalValue: cartValue,
        items: []
    };

    // Loop through all variant cards to collect selected items
    $('.variant-mini-card').each(function() {
        const card = $(this);
        const qty = parseInt(card.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantId = card.data('variant-id');
            const variantName = card.find('.variant-mini-name').text();
            const variantSku = card.data('sku');
            const priceText = card.find('.variant-mini-price').text();
            const price = parseFloat(priceText.replace('$', ''));

            orderDetails.items.push({
                variantId: variantId,
                name: variantName,
                sku: variantSku,
                price: price,
                quantity: qty,
                total: price * qty
            });
        }
    });

    // Show loading state
    showStatus('Placing your order...', 'info');

    // Prepare Shopify draft order format
    const draftOrderData = {
        draft_order: {
            line_items: orderDetails.items.map(item => ({
                variant_id: parseInt(item.variantId), // Use the correct variant ID
                quantity: item.quantity
            })),
            applied_discount: {
                description: "Wholesale Discount",
                value_type: "percentage",
                value: "5.0",
                title: "WS5"
            },
            customer: {
                id: parseInt(companyId) || companyId
            },
            use_customer_default_address: true
        }
    };

    // Send order to webhook
    $.ajax({
        url: 'https://n8n.srv1088673.hstgr.cloud/webhook/Post_draft_order',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(draftOrderData),
        success: function(response) {
            console.log('Order placed successfully:', response);

            // Display success message
            let successMessage = `✅ Order placed successfully!\n\n`;
            successMessage += `Order ID: ${response.order_id || 'Processing...'}\n`;
            successMessage += `Company: ${companyId}\n`;
            successMessage += `Total Items: ${orderDetails.totalItems}\n`;
            successMessage += `Total Value: $${orderDetails.totalValue.toFixed(2)}\n\n`;
            successMessage += 'Thank you for your business!';

            showStatus(successMessage, 'success');

            // Reset cart after successful order
            cartItems = 0;
            cartValue = 0;
            $('.quantity-badge').text('0');
            updateFloatingPurchase();

            // Redirect to order confirmation page after a delay
            setTimeout(() => {
                window.location.href = 'order-confirmation.html';
            }, 3000);

            console.log('Order finalized:', orderDetails);
        },
        error: function(xhr, status, error) {
            console.error('Order placement failed:', status, error);

            let errorMessage = 'Failed to place order. ';
            if (xhr.responseText) {
                try {
                    const errorData = JSON.parse(xhr.responseText);
                    errorMessage += errorData.message || errorData.error || xhr.responseText;
                } catch (e) {
                    errorMessage += xhr.responseText;
                }
            } else {
                errorMessage += 'Please try again or contact support.';
            }

            showStatus(errorMessage, 'error');
        }
    });
};

// Bulk buy function for products without variants
window.bulkBuy = function(variantId, variantName, price, sku) {
    // For now, just show an alert. In a real implementation, this would integrate with your ordering system
    showStatus(`Added ${variantName} (SKU: ${sku}) to bulk order - $${price.toFixed(2)}`, 'success');

    // You can extend this to add to a cart, send to your backend, etc.
    console.log('Bulk buy:', { variantId, variantName, price, sku });
};

// Common buy function for products with variants
window.bulkBuyProduct = function(productId, productName) {
    const productCard = $(`.product-card:has(.variant-mini-card[data-variant-id*="${productId}"])`);
    const orderItems = [];

    productCard.find('.variant-mini-card').each(function() {
        const variantCard = $(this);
        const variantId = variantCard.data('variant-id');
        const qty = parseInt(variantCard.find('.quantity-badge').text()) || 0;

        if (qty > 0) {
            const variantName = variantCard.find('.variant-mini-name').text();
            const variantSku = variantCard.data('sku');
            const variantPrice = parseFloat(variantCard.find('.variant-mini-price').text().replace('$', ''));

            orderItems.push({
                variantId,
                variantName,
                variantSku,
                price: variantPrice,
                quantity: qty,
                total: variantPrice * qty
            });
        }
    });

    if (orderItems.length === 0) {
        showStatus('Please select quantities for at least one variant', 'warning');
        return;
    }

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = orderItems.reduce((sum, item) => sum + item.total, 0);

    // Reset quantities after successful order
    productCard.find('.quantity-badge').text('0');
    updateCommonBuyButton(productId);

    showStatus(`Added ${totalItems} items of ${productName} to order - Total: $${totalValue.toFixed(2)}`, 'success');

    console.log('Bulk order:', {
        productId,
        productName,
        items: orderItems,
        totalItems,
        totalValue
    });
};