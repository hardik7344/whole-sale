// UI management module

// Enhanced URL parameter handling
function getUrlParameter(name) {
    name = name.replace(/[\[]/, '\\[').replace(/[\]]/, '\\]');
    const regex = new RegExp('[\\?&]' + name + '=([^&#]*)');
    const results = regex.exec(location.search);
    return results === null ? '' : decodeURIComponent(results[1].replace(/\+/g, ' '));
}

// Company data storage
let companyData = {
    id: '',
    name: '',
    email: '',
    pastOrders: [],
    lastLogin: null
};

// Global variables
let currentPage = 0;
let isLoading = false;
let hasMoreProducts = true;
let companyCode = '';
let urlCompanyCode = '';
let savedCompanyCode = '';
let cartItems = 0;
let cartValue = 0;
let allProducts = [];
let filteredProducts = [];
let currentSearchTerm = '';
let currentVariantMode = 'accordion'; // Default mode - shows all variants expanded

// Global Loader System Functions
function initGlobalLoader() {
    const loader = $('#globalLoader');
    const progressFill = $('#progressFill');
    const progressText = $('#progressText');
    const loaderTitle = $('.global-loader-title');

    // Show loader immediately
    loader.addClass('show');
    updateProgress(10, 'Loading interface...');

    // Page-specific loading messages
    updateProgress(20, 'Checking authentication...');

    // Simulate progressive loading
    setTimeout(() => updateProgress(30, 'Loading company data...'), 300);
    setTimeout(() => updateProgress(40, 'Preparing catalog...'), 600);
    setTimeout(() => updateProgress(50, 'Connecting to server...'), 900);

    // Monitor for content loading completion
    let contentCheckInterval = setInterval(() => {
        if (checkMainContentLoaded()) {
            updateProgress(90, 'Finalizing...');
            setTimeout(() => {
                hideGlobalLoader();
                clearInterval(contentCheckInterval);
            }, 500);
        }
    }, 100);

    // Fallback: hide loader after 10 seconds max
    setTimeout(() => {
        hideGlobalLoader();
        clearInterval(contentCheckInterval);
    }, 10000);
}

function updateProgress(percentage, message) {
    $('#progressFill').css('width', percentage + '%');
    $('#progressText').text(message);

    // Update title based on progress
    if (percentage < 40) {
        $('.global-loader-title').text('Loading...');
    } else if (percentage < 80) {
        $('.global-loader-title').text('Preparing Content...');
    } else {
        $('.global-loader-title').text('Almost Ready...');
    }
}

function checkMainContentLoaded() {
    // Check for various content indicators based on page type
    const currentPage = window.location.pathname.split('/').pop();

    if (currentPage === 'index.html' || currentPage === '') {
        // Main catalog page
        return $('#results').length > 0 &&
               ($('.product-card').length > 0 || $('#status').is(':visible'));
    } else if (currentPage === 'cart.html') {
        // Cart page
        return $('#cartContent').length > 0 &&
               ($('.cart-item').length > 0 || $('.empty-cart').length > 0);
    } else if (currentPage === 'account.html') {
        // Account page
        return $('#accountContent').length > 0 &&
               ($('.account-card').length > 0 || $('.account-error').length > 0);
    } else if (currentPage === 'order-history.html') {
        // Order history page
        return $('#orderHistoryContent').length > 0 &&
               ($('.orders-list').length > 0 || $('.empty-history').length > 0);
    } else if (currentPage === 'order-confirmation.html') {
        // Order confirmation page
        return $('#orderDetails').length > 0 &&
               $('.confirmation-card').length > 0;
    }

    // Default check: any main content area with content
    return $('[id*="Content"], #results, .container').length > 0;
}

function hideGlobalLoader() {
    updateProgress(100, 'Complete!');
    $('body').addClass('content-loaded');

    // Remove loader after animation
    setTimeout(() => {
        $('#globalLoader').remove();
    }, 300);
}

// Load saved cart data and restore quantities
function loadSavedCartData() {
    console.log('loadSavedCartData called');
    const cartData = localStorage.getItem('cart');
    if (!cartData) {
        console.log('No saved cart data found');
        return;
    }

    try {
        const cart = JSON.parse(cartData);
        console.log('Loaded saved cart:', cart);

        if (cart.items && cart.items.length > 0) {
            // Restore quantities in DOM
            cart.items.forEach(item => {
                const variantCard = $(`.variant-mini-card[data-variant-id="${item.variantId}"]`);
                if (variantCard.length > 0) {
                    const qtyElement = variantCard.find('.quantity-badge');
                    qtyElement.text(item.quantity).show();
                    console.log(`Restored quantity ${item.quantity} for variant ${item.variantId}`);
                } else {
                    console.log(`Variant card not found for ${item.variantId}`);
                }
            });

            // Update global cart totals
            cartItems = cart.totalItems || 0;
            cartValue = cart.totalValue || 0;
            updateFloatingPurchase();
            console.log('Restored cart totals - items:', cartItems, 'value:', cartValue);
        }
    } catch (e) {
        console.error('Error loading saved cart data:', e);
    }
}

// Make functions globally available
window.updateLoaderProgress = updateProgress;
window.hideGlobalLoader = hideGlobalLoader;

// Show status messages
function showStatus(message, type = 'info') {
    const statusDiv = $('#status');
    statusDiv.removeClass('alert-error alert-success alert-warning').addClass(
        type === 'error' ? 'alert-error' :
        type === 'success' ? 'alert-success' :
        type === 'warning' ? 'alert-warning' : ''
    ).html(`
        <i class="fas fa-${
            type === 'error' ? 'exclamation-triangle' :
            type === 'success' ? 'check-circle' :
            'info-circle'
        }"></i>
        ${message}
    `).show();

    if (type === 'success') {
        setTimeout(() => statusDiv.fadeOut(), 5000);
    }
}

// Functions to handle page switching
function showLandingPage() {
    $('#landingPage').show();
    $('#controlsSection').hide();
    $('#searchSidebar').hide();
    $('#results').hide();
    $('#mobileWelcome').hide();
    $('#floatingPurchaseBtn').hide();
}

function showMainApp() {
    $('#landingPage').hide();
    $('#controlsSection').show();

    // Show simple search bar on both desktop and mobile
    $('#searchBar').show();

    $('#results').show();

    // Mobile-specific UI elements
    if (window.innerWidth <= 768) {
        $('#mobileHeader').show();
        $('#centralBuyBtn').show();
    } else {
        $('#floatingPurchaseBtn').show();
    }

    // Update user info
    if (companyData.id) {
        $('#userInfo').show();
        $('#userName').text(companyData.name || 'User');
        $('#userCompanyId').text(companyData.id);
    }

    $('#companyId').val(companyCode);

    // Show welcome message for returning users
    if (!urlCompanyCode && savedCompanyCode) {
        showStatus(`Welcome back, ${companyData.name}! Loading your catalog...`, 'success');
    } else if (urlCompanyCode) {
        showStatus(`Welcome, ${companyData.name}! Loading your personalized catalog...`, 'success');
    }

    // Trigger company data loaded event for variant mode selector
    $(document).trigger('companyDataLoaded');

    // Initialize variant mode selector after showing main app
    setTimeout(() => {
        initVariantModeSelector();
    }, 500);

    fetchProducts(false);
}


// Navigation functions
window.goToAccount = function() {
    window.location.href = 'account.html';
};

window.goToOrders = function() {
    window.location.href = 'order-history.html';
};

// Initialize variant mode selector
function initVariantModeSelector() {
    const controlsGrid = $('#controlsSection').find('.controls-grid');

    // Create selector if it doesn't exist
    if ($('#variantMode').length === 0) {
        const modeSelector = `
            <div class="variant-mode-selector">
                <label for="variantMode">
                    <i class="fas fa-layer-group"></i>
                    Variant Display Mode:
                </label>
                <select id="variantMode" class="variant-mode-select" aria-label="Choose how product variants are displayed">
                    <option value="accordion" selected>📋 Accordion (All Expanded)</option>
                    <option value="collapsible">🔽 Collapsible Cards</option>
                    <option value="progressive">⚡ Progressive Disclosure</option>
                    <option value="tabs">📑 Tab Interface</option>
                    <option value="masonry">📝 List View</option>
                </select>
                <div class="variant-mode-help">
                    <small>💡 Switch between different ways to display product variants</small>
                </div>
            </div>
        `;
        controlsGrid.prepend(modeSelector);
    }

    // Always bind the change handler (rebind if already exists)
    $('#variantMode').off('change').change(function() {
        const newMode = $(this).val();
        const oldMode = currentVariantMode;
        currentVariantMode = newMode;

        // Save preference
        localStorage.setItem('variantDisplayMode', currentVariantMode);

        // Update display with animation
        updateAllVariantDisplays();

        // Show feedback
        const modeNames = {
            'accordion': 'Accordion View',
            'collapsible': 'Collapsible Cards',
            'progressive': 'Progressive Disclosure',
            'tabs': 'Tab Interface',
            'masonry': 'List View'
        };

        showStatus(`Switched to ${modeNames[newMode]} mode`, 'success');

        console.log(`Variant display mode changed from ${oldMode} to ${newMode}`);
    });

    // Load saved mode
    const savedMode = localStorage.getItem('variantDisplayMode');
    if (savedMode) {
        currentVariantMode = savedMode;
        $('#variantMode').val(savedMode);
    }

    // Add keyboard navigation
    $('#variantMode').off('keydown').on('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            $(this).trigger('change');
        }
    });

    // Add focus styling
    $('#variantMode').off('focus blur').on('focus', function() {
        $(this).parent().addClass('focused');
    }).on('blur', function() {
        $(this).parent().removeClass('focused');
    });
}

// Cycle through variant display modes with keyboard shortcut
function cycleVariantDisplayMode() {
    const modes = ['accordion', 'collapsible', 'progressive', 'tabs', 'masonry'];
    const currentIndex = modes.indexOf(currentVariantMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    const nextMode = modes[nextIndex];

    // Update select if it exists
    if ($('#variantMode').length) {
        $('#variantMode').val(nextMode);
    }

    // Trigger change event
    currentVariantMode = nextMode;
    updateAllVariantDisplays();
    localStorage.setItem('variantDisplayMode', currentVariantMode);

    const modeNames = {
        'accordion': 'Accordion View',
        'collapsible': 'Collapsible Cards',
        'progressive': 'Progressive Disclosure',
        'tabs': 'Tab Interface',
        'masonry': 'List View'
    };

    showStatus(`🔄 Switched to ${modeNames[nextMode]} mode (Ctrl+Shift+V)`, 'success');
    console.log(`Cycled to variant display mode: ${nextMode}`);
}

// Collapse all variants with Escape key
function collapseAllVariants() {
    $('.variants-accordion.expanded').each(function() {
        const accordion = $(this);
        const content = accordion.find('.variants-accordion-content');
        const icon = accordion.find('.variants-toggle-icon');
        const header = accordion.find('.variants-accordion-header');

        accordion.removeClass('expanded');
        content.css('max-height', '0');
        icon.css('transform', 'rotate(0deg)');
        header.attr('aria-expanded', 'false');
    });

    $('.variants-collapsible.expanded').each(function() {
        const collapsible = $(this);
        const content = collapsible.find('.variants-collapsible-content');
        const arrow = collapsible.find('.variants-collapsible-arrow');
        const toggle = collapsible.find('.variants-collapsible-toggle');

        collapsible.removeClass('expanded');
        content.css('max-height', '0');
        arrow.css('transform', 'rotate(-90deg)');
        toggle.attr('aria-expanded', 'false');
    });

    showStatus('🔼 All variants collapsed (Escape key)', 'info');
    console.log('All variants collapsed');
}

// Initialize UI on document ready
$(document).ready(function() {
    // Initialize Global Loader System
    initGlobalLoader();

    // Initialize company code and data
    urlCompanyCode = getUrlParameter('company') || getUrlParameter('company_id') || getUrlParameter('companyId');
    savedCompanyCode = localStorage.getItem('savedCompanyId');
    const savedCompanyData = localStorage.getItem('companyData');

    if (urlCompanyCode) {
        companyCode = urlCompanyCode;
        localStorage.setItem('savedCompanyId', companyCode);
        console.log('Company ID from URL:', companyCode);

        // Simulate company data retrieval
        companyData = {
            id: companyCode,
            name: `Company ${companyCode}`,
            email: `contact@company${companyCode}.com`,
            pastOrders: [
                { id: 'ORD-001', date: '2024-11-15', total: 1250.00, status: 'Delivered' },
                { id: 'ORD-002', date: '2024-11-20', total: 890.50, status: 'Processing' }
            ],
            lastLogin: new Date().toISOString()
        };
        localStorage.setItem('companyData', JSON.stringify(companyData));

    } else if (savedCompanyData && savedCompanyCode) {
        try {
            companyData = JSON.parse(savedCompanyData);
            companyCode = savedCompanyCode;
            console.log('Using saved company data:', companyData);
        } catch (e) {
            console.error('Error parsing saved company data:', e);
            companyCode = savedCompanyCode;
        }
    }

    // Show welcome message on mobile devices
    if (window.innerWidth <= 768) {
        $('#mobileWelcome').show();
    }

    // Load saved cart data if exists
    loadSavedCartData();

    // Initialize app based on company code availability
    if (companyCode) {
        // User has company code - show main app
        showMainApp();
    } else {
        // No company code - show landing page
        showLandingPage();
    }

    // Initialize variant mode selector when main app is shown
    setTimeout(() => {
        if ($('#controlsSection').is(':visible')) {
            initVariantModeSelector();
        }
    }, 1000);

    // Also initialize when company data is loaded
    $(document).on('companyDataLoaded', function() {
        initVariantModeSelector();
    });

    // Add keyboard shortcuts for variant display modes
    $(document).on('keydown', function(e) {
        // Ctrl+Shift+V to cycle through variant display modes
        if (e.ctrlKey && e.shiftKey && e.key === 'V') {
            e.preventDefault();
            cycleVariantDisplayMode();
        }

        // Escape key to collapse all variants
        if (e.key === 'Escape') {
            collapseAllVariants();
        }
    });

    // Simple search functionality
    $('#productSearch').on('input', function(e) {
        const searchTerm = $(this).val().trim();
        searchProducts(searchTerm);
    });

    // Load more products
    $('#loadMoreBtn').click(loadMoreProducts);

    // Company validation and switching
    $('#loadProducts').click(function() {
        const inputCompanyCode = $('#companyId').val().trim();

        if (!inputCompanyCode) {
            showStatus('Please enter a Company ID', 'error');
            return;
        }

        // Show loading state
        $('#loadProducts').prop('disabled', true).text('Validating...');

        // Validate company ID with API call
        $.ajax({
            url: 'https://n8n.srv1088673.hstgr.cloud/webhook/Get_Comapny_Info',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ company_id: inputCompanyCode }),
            timeout: 30000,
            success: function(response) {
                console.log('Company validation response:', response);

                // Check if response contains valid company/customer data
                let isValid = false;
                let companyInfo = null;

                if (response && typeof response === 'object') {
                    // Check for various possible response formats with actual data
                    if (response.customer && Object.keys(response.customer).length > 0) {
                        companyInfo = response.customer;
                        isValid = true;
                    } else if (response.company && Object.keys(response.company).length > 0) {
                        companyInfo = response.company;
                        isValid = true;
                    } else if (response.data && Object.keys(response.data).length > 0) {
                        companyInfo = response.data;
                        isValid = true;
                    } else if (Array.isArray(response) && response.length > 0 && response[0] && Object.keys(response[0]).length > 0) {
                        companyInfo = response[0];
                        isValid = true;
                    } else if (!Array.isArray(response) && Object.keys(response).length > 1) {
                        // Must have more than just basic object structure
                        companyInfo = response;
                        isValid = true;
                    }
                }

                // Additional validation: must have at least a name or email or some identifier
                if (isValid && companyInfo) {
                    const hasValidData = companyInfo.name || companyInfo.first_name || companyInfo.email ||
                                        companyInfo.company || companyInfo.id || companyInfo.customer_id;
                    if (!hasValidData) {
                        isValid = false;
                        console.log('Response lacks meaningful company data:', companyInfo);
                    }
                }

                if (isValid && companyInfo) {
                    // Save validated company data
                    companyCode = inputCompanyCode;
                    localStorage.setItem('savedCompanyId', companyCode);

                    // Store company data for display
                    companyData = {
                        id: companyCode,
                        name: companyInfo.name || companyInfo.first_name || `Company ${companyCode}`,
                        email: companyInfo.email || `contact@company${companyCode}.com`,
                        phone: companyInfo.phone,
                        company: companyInfo.company,
                        first_name: companyInfo.first_name,
                        last_name: companyInfo.last_name,
                        orders_count: companyInfo.orders_count,
                        total_spent: companyInfo.total_spent,
                        last_order_name: companyInfo.last_order_name,
                        created_at: companyInfo.created_at,
                        default_address: companyInfo.default_address,
                        pastOrders: [
                            { id: 'ORD-001', date: '2024-11-15', total: 1250.00, status: 'Delivered' },
                            { id: 'ORD-002', date: '2024-11-20', total: 890.50, status: 'Processing' }
                        ],
                        lastLogin: new Date().toISOString()
                    };
                    localStorage.setItem('companyData', JSON.stringify(companyData));

                    console.log('Company validated and data saved:', companyData);
                    showStatus(`Welcome, ${companyData.name}!`, 'success');
                    showMainApp();
                } else {
                    // Invalid or empty response
                    showStatus('Invalid Company ID. Please check your Company ID and try again.', 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('Company validation failed:', status, error);

                let errorMessage = 'Login failed. ';
                if (xhr.status === 0) {
                    errorMessage += 'Network error. Please check your internet connection.';
                } else if (xhr.status === 404) {
                    errorMessage += 'Company ID not found. Please check your Company ID.';
                } else if (xhr.responseText) {
                    try {
                        const errorData = JSON.parse(xhr.responseText);
                        errorMessage += errorData.message || errorData.error || 'Invalid Company ID.';
                    } catch (e) {
                        errorMessage += 'Please check your Company ID and try again.';
                    }
                } else {
                    errorMessage += 'Please check your Company ID and try again.';
                }

                showStatus(errorMessage, 'error');
            },
            complete: function() {
                // Re-enable button
                $('#loadProducts').prop('disabled', false).text('Access Catalog');
            }
        });
    });

    // Switch company functionality
    $('#changeCompany').click(function() {
        // Clear saved data
        localStorage.removeItem('savedCompanyId');
        localStorage.removeItem('companyData');

        // Reset variables
        companyCode = '';
        companyData = {
            id: '',
            name: '',
            email: '',
            pastOrders: [],
            lastLogin: null
        };

        // Show landing page
        showLandingPage();
        showStatus('Please enter a new Company ID to continue', 'info');
    });

    // Auto-save variant states periodically
    setInterval(saveVariantStates, 10000); // Save every 10 seconds
});