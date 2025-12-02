/**
 * Shared Components JavaScript
 * Contains reusable functions for account drawer and navigation
 * Used across all pages to eliminate code duplication
 */

// Global functions that need to be available for onclick handlers
window.toggleAccountDrawer = function() {
    const drawer = $('#accountDrawer');
    const backdrop = $('#accountDrawerBackdrop');
    const isOpen = drawer.hasClass('open');

    if (isOpen) {
        drawer.removeClass('open');
        backdrop.removeClass('show');
    } else {
        loadAccountDrawerInfo();
        drawer.addClass('open');
        backdrop.addClass('show');
    }
};

window.loadAccountDrawerInfo = function() {
    const companyId = localStorage.getItem('savedCompanyId');
    const drawerBody = $('#accountDrawerBody');

    if (!companyId) {
        drawerBody.html(`
            <div class="drawer-empty">
                <i class="fas fa-exclamation-triangle"></i>
                <p>No company ID found</p>
                <button onclick="toggleAccountDrawer(); window.location.href='index.html'" class="btn btn-primary">Login</button>
            </div>
        `);
        return;
    }

    drawerBody.html(`
        <div class="drawer-loading">
            <div class="spinner"></div>
            <p>Loading account info...</p>
        </div>
    `);

    // Load company info for drawer
    $.ajax({
        url: 'https://n8n.srv1088673.hstgr.cloud/webhook/Get_Comapny_Info',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ company_id: companyId }),
        success: function(response) {
            let company = null;
            if (response.customer) {
                company = response.customer;
            } else if (response.company) {
                company = response.company;
            } else if (Array.isArray(response) && response.length > 0) {
                company = response[0];
            } else if (typeof response === 'object' && response.first_name) {
                company = response;
            } else {
                company = { first_name: 'Unknown', last_name: 'Customer', email: 'Not available' };
            }

            const html = `
                <div class="drawer-company-info">
                    <div class="drawer-company-header">
                        <h4>${company.first_name && company.last_name ? `${company.first_name} ${company.last_name}` : company.name || `Customer ${companyId}`}</h4>
                        <span class="company-id">ID: ${companyId}</span>
                    </div>

                    <div class="customer-details">
                        ${company.first_name && company.last_name ? `<p><i class="fas fa-user"></i> ${company.first_name} ${company.last_name}</p>` : ''}
                        ${company.email ? `<p><i class="fas fa-envelope"></i> ${company.email}</p>` : ''}

                        ${company.default_address ? `
                        <div class="address-section">
                            <h5><i class="fas fa-map-marker-alt"></i> Default Address</h5>
                            <p>${company.default_address.first_name || company.first_name || ''} ${company.default_address.last_name || company.last_name || ''}</p>
                            ${company.default_address.company ? `<p>${company.default_address.company}</p>` : ''}
                            <p>${company.default_address.address1 || ''}</p>
                            ${company.default_address.address2 ? `<p>${company.default_address.address2}</p>` : ''}
                            <p>${company.default_address.city || ''}, ${company.default_address.province || ''} ${company.default_address.zip || ''}</p>
                            <p>${company.default_address.country || ''}</p>
                        </div>
                        ` : ''}
                    </div>

                    <div class="drawer-actions">
                        <button onclick="logout()" class="btn btn-outline">
                            <i class="fas fa-sign-out-alt"></i> Logout
                        </button>
                    </div>
                </div>
            `;
            drawerBody.html(html);
        },
        error: function(xhr, status, error) {
            console.error('Failed to load account drawer:', status, error);
            drawerBody.html(`
                <div class="drawer-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load account info</p>
                    <button onclick="loadAccountDrawerInfo()" class="btn btn-secondary">Retry</button>
                </div>
            `);
        }
    });
};

window.logout = function() {
    localStorage.removeItem('savedCompanyId');
    localStorage.removeItem('companyData');
    localStorage.removeItem('cart');
    localStorage.removeItem('mobileHintShown');
    toggleAccountDrawer();
    setTimeout(() => window.location.href = 'index.html', 300);
};

// Navigation functions
window.goToHome = function() {
    window.location.href = 'index.html';
};

window.goToCart = function() {
    window.location.href = 'cart.html';
};

window.goToOrders = function() {
    window.location.href = 'order-history.html';
};

window.goToAccount = function() {
    window.location.href = 'account.html';
};

// Purchase items function - can be overridden by page-specific implementations
window.purchaseItems = function() {
    // Default implementation - redirect to cart for review
    console.log('Purchase items clicked - redirecting to cart for review');
    window.location.href = 'cart.html';
};

// Update navigation cart display
window.updateNavigationCart = function(cartItems = 0, cartValue = 0) {
    const navCartBadge = $('#navCartBadge');
    const navCartTotal = $('#navCartTotal');

    if (navCartBadge.length) {
        navCartBadge.text(cartItems);
        navCartBadge.toggle(cartItems > 0);
    }

    if (navCartTotal.length) {
        navCartTotal.text(`$${cartValue.toFixed(2)}`);
    }
};

// Set active navigation item
window.setActiveNavigation = function(page) {
    $('.nav-item').removeClass('active');
    // Handle special cases for navigation mapping
    if (page === 'index' || page === '' || page === 'home') {
        $('.nav-item[data-page="home"]').addClass('active');
    } else if (page === 'cart') {
        $('.central-buy-nav').addClass('active');
    } else {
        $(`.nav-item[data-page="${page}"]`).addClass('active');
    }
};

// Initialize common components
window.initializeSharedComponents = function() {
    // Show mobile header if on mobile device
    if (window.innerWidth <= 768) {
        $('#mobileHeader').show();
    }

    // Initialize navigation cart display
    const cartData = JSON.parse(localStorage.getItem('cart') || '{"items": [], "totalItems": 0, "totalValue": 0}');
    updateNavigationCart(cartData.totalItems || 0, cartData.totalValue || 0);

    // Set active navigation based on current page
    const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
    setActiveNavigation(currentPage);
};

// Load mobile navigation component
window.loadMobileNavigation = function() {
    // Only load if we don't already have navigation
    if ($('.mobile-bottom-nav').length === 0) {
        fetch('components/mobile-navigation.html')
            .then(response => response.text())
            .then(html => {
                document.body.insertAdjacentHTML('beforeend', html);
                console.log('Mobile navigation loaded');
            })
            .catch(error => {
                console.error('Failed to load mobile navigation:', error);
            });
    }
};

// Make functions available globally
$(document).ready(function() {
    initializeSharedComponents();
    loadMobileNavigation();
});