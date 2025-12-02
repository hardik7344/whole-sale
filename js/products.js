// Products management module
const N8N_WEBHOOK_URL = 'https://n8n.srv1088673.hstgr.cloud/webhook/get_products';
const PRODUCTS_PER_PAGE = 50; // Load 50 products at a time

// Initialize products grid
function initializeProductsGrid() {
    const html = '<div class="products-section">' +
        '<div class="section-header">' +
        '</div>' +
        '<div id="productsGrid" class="products-grid"></div>' +
        '</div>';
    $('#results').html(html);
}

// Display products (append mode for infinite loading)
function displayProducts(productList, append = false) {
    console.log('displayProducts called with:', productList);

    if (!productList || productList.length === 0) {
        console.log('No products to display');
        if (!append) {
            $('#productsGrid').html('<div class="loading"><p>No products found.</p></div>');
        }
        $('#loadMoreContainer').hide();
        hasMoreProducts = false;
        return;
    }

    // Store all products for search/filter functionality
    if (!append) {
        allProducts = [...productList];
        filteredProducts = [...productList];
        console.log('Stored', allProducts.length, 'products for search/filter');
    } else {
        allProducts = [...allProducts, ...productList];
        filteredProducts = [...allProducts];
    }

    // Check if we have more products to load
    hasMoreProducts = productList.length === PRODUCTS_PER_PAGE;
    console.log('Has more products:', hasMoreProducts);

    if (!append) {
        $('#productsGrid').empty();
        currentPage = 0;
    }

    let html = '';
    console.log('Processing', productList.length, 'products');

    productList.forEach((product, index) => {
        console.log('Processing product', index, ':', product);
        const title = product.title || product.name || 'Unknown Product';
        const vendor = product.vendor || product.brand || 'Unknown Vendor';
        let description = product.description || product.descriptionHtml || product.body_html || '';

        // Clean up description and check if it's meaningful
        if (description) {
            description = description.replace(/<[^>]*>/g, '').trim(); // Remove HTML tags
            if (description.length < 10 || description.toLowerCase().includes('no description')) {
                description = ''; // Don't show if too short or generic
            }
        }

        const sku = product.sku || product.productCode || 'N/A';
        const price = parseFloat(product.price || product.retail_price || product.cost || 0);

        console.log('Product details:', { title, vendor, sku, price });

        html += `
            <div class="product-card" data-product-id="${product.id || index}" data-variants='${JSON.stringify(product.variants || product.options || [])}'>
                <div class="product-header">
                    <h3 class="product-title">${title}</h3>
                </div>
        `;

        // Use expandable variants system
        const productVariants = product.variants || product.options || [];

        // Only show product price if there are no variants
        if (!productVariants || productVariants.length === 0) {
            html += `<div class="product-price">${price.toFixed(2)}</div>`;
            html += `
                <div class="variants-section">
                    <div class="variants-masonry">
                        <div class="variant-mini-card">
                            <div class="variant-mini-content">
                                <div class="variant-mini-name">Standard</div>
                                <div class="variant-mini-price">${price.toFixed(2)}</div>
                            </div>
                            <button class="bulk-buy-btn" onclick="bulkBuy('${product.id || Math.random()}', '${title}', ${price}, '${sku}')">
                                <i class="fas fa-shopping-cart"></i>
                                Buy
                            </button>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Generate variants using current display mode
            html += `<div class="variants-section">`;

            let variantsHtml = '';
            switch (currentVariantMode) {
                case 'accordion':
                    variantsHtml = generateAccordionVariants(product.id || index, productVariants);
                    break;
                case 'collapsible':
                    variantsHtml = generateCollapsibleVariants(product.id || index, productVariants);
                    break;
                case 'progressive':
                    variantsHtml = generateProgressiveVariants(product.id || index, productVariants);
                    break;
                case 'tabs':
                    variantsHtml = generateTabVariants(product.id || index, productVariants);
                    break;
                case 'masonry':
                default:
                    variantsHtml = generateMasonryVariants(productVariants);
                    break;
            }

            html += variantsHtml;
            html += `</div>`;
        }

        html += '</div>';
    });

    console.log('Generated HTML length:', html.length);
    console.log('Generated HTML preview:', html.substring(0, 200) + '...');

    console.log('Checking productsGrid element exists:', $('#productsGrid').length);
    console.log('productsGrid element:', $('#productsGrid')[0]);

    if (append) {
        console.log('Appending HTML to productsGrid');
        $('#productsGrid').append(html);
    } else {
        console.log('Setting HTML to productsGrid');
        $('#productsGrid').html(html);
    }

    console.log('After insertion, productsGrid children:', $('#productsGrid').children().length);
    console.log('Product cards found:', $('.product-card').length);

    // Force visibility check
    setTimeout(() => {
        console.log('Visibility check - productsGrid display:', $('#productsGrid').css('display'));
        console.log('Visibility check - product cards visible:', $('.product-card:visible').length);
        console.log('Visibility check - total product cards:', $('.product-card').length);

        // Add a visual indicator
        if ($('.product-card').length > 0) {
            console.log('✅ Products inserted successfully!');
            console.log('📊 Total products displayed:', $('.product-card').length);
            console.log('📦 Total variants displayed:', $('.variant-mini-card').length);

            // Add a temporary visual confirmation
            showStatus(`✅ ${$('.product-card').length} products with ${$('.variant-mini-card').length} variants displayed!`, 'success');
        } else {
            console.log('❌ No product cards found after insertion');
            showStatus('❌ Products processed but not displayed', 'error');
        }
    }, 100);

    // Hide quantity badges with 0 initially
    $('.quantity-badge').each(function() {
        const badge = $(this);
        if (parseInt(badge.text()) === 0) {
            badge.hide();
        }
    });

    // Update quantity button states for all variants
    $('.variant-mini-card').each(function() {
        const variantId = $(this).data('variant-id');
        if (variantId) {
            updateQuantityButtonStates(variantId);
        }
    });

    // Highlight newly loaded variants and restore saved states
    if (!append) {
        setTimeout(() => {
            highlightNewVariants();
            restoreVariantStates();
            loadSavedCartData(); // Restore cart quantities
        }, 500);
    }

    // Show/hide load more button
    if (hasMoreProducts) {
        $('#loadMoreContainer').show();
        $('#loadMoreBtn').prop('disabled', false).text('Load More Products');
    } else {
        $('#loadMoreContainer').hide();
    }

    // Update stats (removed as requested)
    const totalProducts = $('#productsGrid .product-card').length;
    const totalVariants = $('#productsGrid .variant-mini-card').length;

    console.log('Stats - Products:', totalProducts, 'Variants:', totalVariants);

    if (!append) {
        showStatus(`Loaded ${productList.length} products`, 'success');
        // Force show results section
        $('#results').show();
        // Show search/filter section after products load
        $('#searchFilterSection').show();
    }
}

// Simple search function
function searchProducts(searchTerm) {
    currentSearchTerm = searchTerm.toLowerCase().trim();

    if (currentSearchTerm === '') {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product => {
            const title = (product.title || product.name || '').toLowerCase();
            const vendor = (product.vendor || product.brand || '').toLowerCase();
            const sku = (product.sku || product.productCode || '').toLowerCase();

            // Search in product-level fields
            const productMatches = title.includes(currentSearchTerm) ||
                                vendor.includes(currentSearchTerm) ||
                                sku.includes(currentSearchTerm);

            // Search in variant-level fields
            const variants = product.variants || product.options || [];
            const variantMatches = variants.some(variant => {
                const variantTitle = (variant.title || variant.name || variant.option || '').toLowerCase();
                const variantSku = (variant.sku || variant.code || '').toLowerCase();
                const variantPrice = (variant.price || '').toString().toLowerCase();

                return variantTitle.includes(currentSearchTerm) ||
                        variantSku.includes(currentSearchTerm) ||
                        variantPrice.includes(currentSearchTerm);
            });

            return productMatches || variantMatches;
        });
    }

    // Update display with search results
    updateProductDisplay(filteredProducts);
}

function updateProductDisplay(productsToDisplay) {
    // Clear current display
    $('#productsGrid').empty();

    if (productsToDisplay.length === 0) {
        $('#productsGrid').html('<div class="loading"><p>No products match your search.</p></div>');
        $('#loadMoreContainer').hide();
        return;
    }

    // Generate HTML for filtered products (reuse existing displayProducts logic)
    let html = '';
    const productsToShow = productsToDisplay.slice(0, PRODUCTS_PER_PAGE);

    productsToShow.forEach((product, index) => {
        const title = product.title || product.name || 'Unknown Product';
        const vendor = product.vendor || product.brand || 'Unknown Vendor';
        let description = product.description || product.descriptionHtml || product.body_html || '';

        if (description) {
            description = description.replace(/<[^>]*>/g, '').trim();
            if (description.length < 10 || description.toLowerCase().includes('no description')) {
                description = '';
            }
        }

        const sku = product.sku || product.productCode || 'N/A';
        const price = parseFloat(product.price || product.retail_price || product.cost || 0);

        html += `
            <div class="product-card" data-product-id="${product.id || index}" data-variants='${JSON.stringify(product.variants || product.options || [])}'>
                <div class="product-header">
                    <h3 class="product-title">${title}</h3>
                </div>
        `;

        // Use expandable variants system
        const productVariants = product.variants || product.options || [];

        // Only show product price if there are no variants
        if (!productVariants || productVariants.length === 0) {
            html += `<div class="product-price">${price.toFixed(2)}</div>`;
            html += `
                <div class="variants-section">
                    <div class="variants-masonry">
                        <div class="variant-mini-card">
                            <div class="variant-mini-content">
                                <div class="variant-mini-name">Standard</div>
                                <div class="variant-mini-price">${price.toFixed(2)}</div>
                            </div>
                            <button class="bulk-buy-btn" onclick="bulkBuy('${product.id || Math.random()}', '${title}', ${price}, '${sku}')">
                                <i class="fas fa-shopping-cart"></i>
                                Buy
                            </button>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Generate variants using current display mode
            html += `<div class="variants-section">`;

            let variantsHtml = '';
            switch (currentVariantMode) {
                case 'accordion':
                    variantsHtml = generateAccordionVariants(product.id || index, productVariants);
                    break;
                case 'collapsible':
                    variantsHtml = generateCollapsibleVariants(product.id || index, productVariants);
                    break;
                case 'progressive':
                    variantsHtml = generateProgressiveVariants(product.id || index, productVariants);
                    break;
                case 'tabs':
                    variantsHtml = generateTabVariants(product.id || index, productVariants);
                    break;
                case 'masonry':
                default:
                    variantsHtml = generateMasonryVariants(productVariants);
                    break;
            }

            html += variantsHtml;
            html += `</div>`;
        }

        html += '</div>';
    });

    $('#productsGrid').html(html);

    // Hide quantity badges initially
    $('.quantity-badge').each(function() {
        const badge = $(this);
        if (parseInt(badge.text()) === 0) {
            badge.hide();
        }
    });

    // Update quantity button states for all variants
    $('.variant-mini-card').each(function() {
        const variantId = $(this).data('variant-id');
        if (variantId) {
            updateQuantityButtonStates(variantId);
        }
    });

    // Show/hide load more based on whether there are more results
    const hasMoreResults = productsToDisplay.length > PRODUCTS_PER_PAGE;
    if (hasMoreResults) {
        $('#loadMoreContainer').show();
        $('#loadMoreBtn').prop('disabled', false).text('Load More Products');
    } else {
        $('#loadMoreContainer').hide();
    }
}

// Fetch products from n8n
function fetchProducts(append = false) {
    if (isLoading) return;

    const companyId = companyCode || $('#companyId').val().trim();

    if (!companyId) {
        showStatus('Please enter a Company ID', 'error');
        return;
    }

    isLoading = true;

    if (!append) {
        $('#results').empty().hide();
        $('#status').empty().hide();
        $('#loadMoreContainer').hide();

        const loadingDiv = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Loading all products...</p>
                <small>Company ID: ${companyId}</small>
            </div>
        `;
        $('#results').html(loadingDiv).show();
    } else {
        $('#loadMoreBtn').prop('disabled', true).text('Loading...');
    }

    $.ajax({
        url: N8N_WEBHOOK_URL,
        method: 'GET',
        timeout: 30000,
        data: {
            company_id: companyId,
            page: currentPage,
            limit: PRODUCTS_PER_PAGE
        },
        success: function(response) {
            console.log('N8N Response:', response);
            console.log('Response type:', typeof response);
            console.log('Is array:', Array.isArray(response));

            // Handle different response formats
            let productData = Array.isArray(response) ? response :
                            (response.data || response.products || response.items || []);

            console.log('Initial productData:', productData);
            console.log('productData length:', productData ? productData.length : 'undefined');

            if (productData.length === 0 && response.products) {
                productData = response.products;
                console.log('Using response.products:', productData);
            }

            console.log('Final productData to display:', productData);
            console.log('Final productData length:', productData ? productData.length : 'undefined');

            if (!append) {
                console.log('Initializing products grid');
                initializeProductsGrid();
                console.log('Initialized products grid');

                // Hide welcome message and controls on mobile when products load
                if (window.innerWidth <= 768) {
                    $('#mobileWelcome').fadeOut();
                    $('#controlsSection').fadeOut();
                }
            }

            console.log('Calling displayProducts with append:', append);
            displayProducts(productData, append);

            // Ensure results are visible
            $('#results').show();
            console.log('Results section shown');

            // Show search sidebar after products load (desktop only)
            if (window.innerWidth > 768) {
                $('#searchSidebar').show();
            }

            if (append) {
                currentPage++;
                console.log('Incremented page to:', currentPage);
            }
        },
        error: function(xhr, status, error) {
            console.error('N8N API Error:', status, error);
            let errorMessage = `Request failed: ${status}`;

            if (xhr.status === 0) {
                errorMessage = 'Network error. Please check your internet connection.';
            } else if (xhr.responseText) {
                try {
                    const errorData = JSON.parse(xhr.responseText);
                    errorMessage += `<br>Server: ${errorData.message || errorData.error || xhr.responseText}`;
                } catch (e) {
                    errorMessage += `<br>Server response: ${xhr.responseText}`;
                }
            }

            showStatus(errorMessage, 'error');
            $('#loadMoreContainer').hide();
        },
        complete: function() {
            isLoading = false;
        }
    });
}

// Load more products
function loadMoreProducts() {
    fetchProducts(true);
}

// Test function to display sample products
window.testDisplay = function() {
    const sampleProducts = [
        {
            id: "test1",
            title: "Test Product 1",
            vendor: "Test Vendor",
            description: "This is a test product",
            sku: "TEST001",
            price: 29.99,
            variants: [
                { id: "v1", title: "Small", sku: "TEST001-S", price: 29.99 },
                { id: "v2", title: "Medium", sku: "TEST001-M", price: 32.99 }
            ]
        },
        {
            id: "test2",
            title: "Test Product 2",
            vendor: "Another Vendor",
            description: "Another test product",
            sku: "TEST002",
            price: 49.99
        }
    ];

    console.log('Testing display with sample products');
    $('#results').hide();
    initializeProductsGrid();
    displayProducts(sampleProducts, false);
};

// Variant generation functions
function generateAccordionVariants(productId, variants) {
    return `
        <div class="variants-accordion expanded" id="accordion-${productId}">
            <div class="variants-accordion-header"
                 onclick="toggleAccordionVariants('${productId}')"
                 tabindex="0"
                 role="button"
                 aria-expanded="true"
                 aria-controls="accordion-content-${productId}"
                 aria-label="Toggle product variants for ${variants.length} available options">
                <div class="variants-summary">
                    <span class="variants-summary-text">${variants.length} variant${variants.length !== 1 ? 's' : ''} available</span>
                    <span class="variants-summary-count">${variants.length}</span>
                </div>
                <div class="variants-toggle-btn">
                    <i class="fas fa-chevron-down variants-toggle-icon" style="transform: rotate(180deg);"></i>
                </div>
            </div>
            <div class="variants-accordion-content"
                 style="max-height: none;"
                 id="accordion-content-${productId}"
                 role="region"
                 aria-labelledby="accordion-header-${productId}">
                <div class="variants-grid">
                    ${variants.map(variant => generateVariantCard(variant)).join('')}
                </div>
            </div>
        </div>
    `;
}

function generateCollapsibleVariants(productId, variants) {
    return `
        <div class="variants-collapsible expanded" id="collapsible-${productId}">
            <button class="variants-collapsible-toggle"
                    onclick="toggleCollapsibleVariants('${productId}')"
                    aria-expanded="true"
                    aria-controls="collapsible-content-${productId}"
                    aria-label="Toggle product variants for ${variants.length} available options">
                <span>${variants.length} variant${variants.length !== 1 ? 's' : ''} available</span>
                <i class="fas fa-chevron-down variants-collapsible-arrow" style="transform: rotate(0deg);"></i>
            </button>
            <div class="variants-collapsible-content"
                 style="max-height: none;"
                 id="collapsible-content-${productId}"
                 role="region"
                 aria-labelledby="collapsible-toggle-${productId}">
                <div class="variants-grid">
                    ${variants.map(variant => generateVariantCard(variant)).join('')}
                </div>
            </div>
        </div>
    `;
}

function generateProgressiveVariants(productId, variants) {
    return `
        <div class="variants-progressive expanded" id="progressive-${productId}">
            <div class="variants-progressive-grid expanded">
                ${variants.map(variant => generateVariantCard(variant)).join('')}
            </div>
        </div>
    `;
}

function generateTabVariants(productId, variants) {
    const chunkSize = Math.ceil(variants.length / 3); // Split into 3 tabs max
    const chunks = [];
    for (let i = 0; i < variants.length; i += chunkSize) {
        chunks.push(variants.slice(i, i + chunkSize));
    }

    let tabsHtml = `
        <div class="variants-tabs" id="tabs-${productId}">
            <div class="variants-tabs-nav">
    `;

    chunks.forEach((chunk, index) => {
        const tabName = index === 0 ? 'all' : `group${index + 1}`;
        const isActive = index === 0 ? 'active' : '';
        const tabLabel = index === 0 ? 'All' : `Group ${index + 1}`;
        const count = chunk.length;

        tabsHtml += `
            <button class="variants-tab-btn ${isActive}" data-tab="${tabName}" onclick="switchVariantTab('${productId}', '${tabName}')">
                ${tabLabel} (${count})
            </button>
        `;
    });

    tabsHtml += `
            </div>
    `;

    chunks.forEach((chunk, index) => {
        const tabName = index === 0 ? 'all' : `group${index + 1}`;
        const isActive = index === 0 ? 'active' : '';

        tabsHtml += `
            <div class="variants-tabs-content ${isActive}" id="tab-content-${productId}-${tabName}">
                <div class="variants-grid">
                    ${chunk.map(variant => generateVariantCard(variant)).join('')}
                </div>
            </div>
        `;
    });

    tabsHtml += `</div>`;
    return tabsHtml;
}

function generateMasonryVariants(variants) {
    return `
        <div class="variants-masonry">
            ${variants.map(variant => generateVariantCard(variant)).join('')}
        </div>
    `;
}

function generateVariantCard(variant) {
    const variantName = variant.title || variant.name || variant.option || 'Default';
    const variantPrice = parseFloat(variant.price || 0);
    const variantSku = variant.sku || '';
    const variantId = variant.id || Math.random();
    const variantQuantity = parseInt(variant.inventory_quantity || variant.available || 0);

    if (variantQuantity <= 0) {
        return `
            <div class="variant-mini-card out-of-stock" data-variant-id="${variantId}" data-quantity="${variantQuantity}">
                <div class="variant-mini-content">
                    <div class="variant-mini-name">${variantName}</div>
                    <div class="variant-mini-price">${variantPrice.toFixed(2)}</div>
                    <div class="variant-mini-quantity">Out of Stock</div>
                </div>
            </div>
        `;
    } else {
        return `
            <div class="variant-mini-card" data-variant-id="${variantId}" data-quantity="${variantQuantity}" data-sku="${variantSku}">
                <div class="variant-mini-content">
                    <div class="variant-mini-name">${variantName}</div>
                    <div class="variant-mini-price">${variantPrice.toFixed(2)}</div>
                    <div class="variant-mini-quantity">Available: ${variantQuantity}</div>
                </div>
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="changeQuantity('${variantId}', -1)">-</button>
                    <div class="cart-icon-container" id="cart-${variantId}">
                        <i class="fas fa-shopping-cart"></i>
                        <span class="quantity-badge">0</span>
                    </div>
                    <button class="quantity-btn" onclick="changeQuantity('${variantId}', 1)">+</button>
                </div>
            </div>
        `;
    }
}

// Bind quantity controls for new variant cards
function bindQuantityControls() {
    $('.variant-mini-card').each(function() {
        const variantId = $(this).data('variant-id');
        if (variantId) {
            updateQuantityButtonStates(variantId);
        }
    });
}

// Highlight newly loaded variants with animation
function highlightNewVariants() {
    // Add pulse animation to newly loaded variants
    $('.variant-mini-card').addClass('newly-loaded');

    // Remove the animation class after it completes
    setTimeout(() => {
        $('.variant-mini-card.newly-loaded').removeClass('newly-loaded');
    }, 1500);
}

// Save and restore variant expanded states
function saveVariantStates() {
    const variantStates = {};
    $('.variants-accordion').each(function() {
        const productId = $(this).attr('id');
        variantStates[productId] = $(this).hasClass('expanded');
    });
    $('.variants-collapsible').each(function() {
        const productId = $(this).attr('id');
        variantStates[productId] = $(this).hasClass('expanded');
    });
    localStorage.setItem('variantExpandedStates', JSON.stringify(variantStates));
}

function restoreVariantStates() {
    const savedStates = localStorage.getItem('variantExpandedStates');
    if (savedStates) {
        try {
            const variantStates = JSON.parse(savedStates);
            Object.keys(variantStates).forEach(productId => {
                const shouldExpand = variantStates[productId];
                const accordion = $(`#accordion-${productId}`);
                const collapsible = $(`#collapsible-${productId}`);

                if (accordion.length && shouldExpand) {
                    accordion.addClass('expanded');
                    accordion.find('.variants-accordion-content').css('max-height', 'none');
                    accordion.find('.variants-toggle-icon').css('transform', 'rotate(180deg)');
                    accordion.find('.variants-accordion-header').attr('aria-expanded', 'true');
                } else if (collapsible.length && shouldExpand) {
                    collapsible.addClass('expanded');
                    collapsible.find('.variants-collapsible-content').css('max-height', 'none');
                    collapsible.find('.variants-collapsible-arrow').css('transform', 'rotate(0deg)');
                    collapsible.find('.variants-collapsible-toggle').attr('aria-expanded', 'true');
                }
            });
        } catch (e) {
            console.warn('Could not restore variant states:', e);
        }
    }
}

// Variant toggle functions
window.toggleAccordionVariants = function(productId) {
    const accordion = $(`#accordion-${productId}`);
    const content = accordion.find('.variants-accordion-content');
    const icon = accordion.find('.variants-toggle-icon');
    const header = accordion.find('.variants-accordion-header');

    if (accordion.hasClass('expanded')) {
        // Collapse
        accordion.removeClass('expanded');
        content.css('max-height', '0');
        icon.css('transform', 'rotate(0deg)');
        header.attr('aria-expanded', 'false');
    } else {
        // Expand
        accordion.addClass('expanded');
        content.css('max-height', content[0].scrollHeight + 'px');
        icon.css('transform', 'rotate(180deg)');
        header.attr('aria-expanded', 'true');
    }

    // Focus management for accessibility
    header.focus();
};

window.toggleCollapsibleVariants = function(productId) {
    const collapsible = $(`#collapsible-${productId}`);
    const content = collapsible.find('.variants-collapsible-content');
    const arrow = collapsible.find('.variants-collapsible-arrow');
    const toggle = collapsible.find('.variants-collapsible-toggle');

    if (collapsible.hasClass('expanded')) {
        // Collapse
        collapsible.removeClass('expanded');
        content.css('max-height', '0');
        arrow.css('transform', 'rotate(-90deg)');
        toggle.attr('aria-expanded', 'false');
    } else {
        // Expand
        collapsible.addClass('expanded');
        content.css('max-height', content[0].scrollHeight + 'px');
        arrow.css('transform', 'rotate(0deg)');
        toggle.attr('aria-expanded', 'true');
    }

    // Focus management for accessibility
    toggle.focus();
};

window.toggleProgressiveVariants = function(productId) {
    const progressive = $(`#progressive-${productId}`);
    const grid = progressive.find('.variants-progressive-grid');
    const showMoreBtn = progressive.find('.variants-progressive-show-more');

    if (grid.hasClass('expanded')) {
        // Collapse
        grid.removeClass('expanded');
        showMoreBtn.text('Show More Variants').removeClass('hidden');
    } else {
        // Expand
        grid.addClass('expanded');
        showMoreBtn.text('Show Less').addClass('hidden');
    }
};

window.switchVariantTab = function(productId, tabName) {
    const tabsContainer = $(`#tabs-${productId}`);

    // Update tab buttons
    tabsContainer.find('.variants-tab-btn').removeClass('active');
    tabsContainer.find(`[data-tab="${tabName}"]`).addClass('active');

    // Update tab content
    tabsContainer.find('.variants-tabs-content').removeClass('active');
    tabsContainer.find(`#tab-content-${productId}-${tabName}`).addClass('active');
};

// Update all variant displays when mode changes
function updateAllVariantDisplays() {
    $('.product-card').each(function() {
        const productId = $(this).data('product-id');
        updateProductVariantDisplay(productId);
    });
}

// Update specific product variant display
function updateProductVariantDisplay(productId) {
    const productCard = $(`.product-card[data-product-id="${productId}"]`);
    const variants = productCard.data('variants') || [];

    if (!variants.length) return;

    let variantsHtml = '';

    switch (currentVariantMode) {
        case 'accordion':
            variantsHtml = generateAccordionVariants(productId, variants);
            break;
        case 'collapsible':
            variantsHtml = generateCollapsibleVariants(productId, variants);
            break;
        case 'progressive':
            variantsHtml = generateProgressiveVariants(productId, variants);
            break;
        case 'tabs':
            variantsHtml = generateTabVariants(productId, variants);
            break;
        case 'masonry':
        default:
            variantsHtml = generateMasonryVariants(variants);
            break;
    }

    productCard.find('.variants-section').html(variantsHtml);

    // Re-bind quantity controls
    bindQuantityControls();
}