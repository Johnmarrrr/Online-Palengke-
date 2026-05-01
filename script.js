/**
 * PRODUCT DATA:
 * This is our "database" stored as an Array of Objects.
 * Each object represents one product in our store.
 */
const products = [
    { id: 1, name: "Fresh Apples", price: 120.00, type: "kilo", image: "inventory/apples.jpg" },
    { id: 2, name: "Yellow Bananas", price: 60.00, type: "kilo", image: "inventory/banana.jpg" },
    { id: 3, name: "Sweet Mais", price: 20.00, type: "piece", image: "inventory/mais.jpg" },
    { id: 4, name: "Ripe Mango", price: 150.00, type: "kilo", image: "inventory/mango.jpg" },
    { id: 5, name: "Juicy Orange", price: 15.00, type: "piece", image: "inventory/orange.jpg" },
    { id: 6, name: "Red Sili", price: 10.00, type: "piece", image: "inventory/sili.jpg" },
    { id: 7, name: "Fresh Tomato", price: 80.00, type: "kilo", image: "inventory/tomato.jpg" },
    { id: 8, name: "Watermelon", price: 100.00, type: "piece", image: "inventory/watermelon.jpg" }
];

/**
 * APP STATE:
 * 'cart' stores the items the user wants to buy.
 * We use localStorage.getItem to remember the cart even if the page refreshes.
 */
let cart = JSON.parse(localStorage.getItem('palengke_cart')) || [];
let buyerDetails = {};

// DOM ELEMENTS: Linking our JS variables to the HTML elements via their IDs.
const productGrid = document.getElementById('product-grid');
const cartItemsContainer = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const grandTotalDisplay = document.getElementById('grand-total');
const deliveryMessage = document.getElementById('delivery-message');
const discountMessage = document.getElementById('discount-message');
const cartSection = document.getElementById('cart-section');
const overlay = document.getElementById('overlay');
const checkoutSection = document.getElementById('checkout-section');
const productLanding = document.getElementById('product-landing');
const summarySection = document.getElementById('summary-section');
const successSection = document.getElementById('success-section');
const checkoutForm = document.getElementById('checkout-form');

/**
 * INITIALIZATION:
 * This code runs as soon as the browser finishes loading the HTML.
 */
document.addEventListener('DOMContentLoaded', () => {
    renderProducts();  // Draw the products on screen
    updateCartUI();    // Sync the cart UI with our 'cart' variable
    setupEventListeners(); // Start listening for clicks
});

/**
 * RENDER PRODUCTS:
 * Converts our data array into HTML cards.
 */
function renderProducts() {
    productGrid.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image-container">
                <img src="${product.image}" alt="${product.name}" class="product-img">
            </div>
            <div class="product-info">
                <div>
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-price">₱${product.price.toFixed(2)} per ${product.type}</p>
                </div>
                <!-- Input field for quantity before adding to cart -->
                <div class="qty-input-group">
                    <label>Qty:</label>
                    <input type="number" 
                           id="qty-input-${product.id}" 
                           value="1" 
                           min="${product.type === 'piece' ? '1' : '0.01'}" 
                           step="${product.type === 'piece' ? '1' : '0.01'}"
                           inputmode="${product.type === 'piece' ? 'numeric' : 'decimal'}"
                           class="qty-field">
                </div>
                <button class="btn btn-primary add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
            </div>
        </div>
    `).join('');
}

/**
 * ADD TO CART:
 * Logic to add an item or increase quantity if it already exists.
 */
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    const existingItem = cart.find(item => item.id === productId);
    
    // Get the quantity from the input field on the card
    const qtyInput = document.getElementById(`qty-input-${productId}`);
    let requestedQty = parseFloat(qtyInput.value) || 1;

    // Enforce Requirements: Piece = Whole (min 1), Kilo = Decimal (min 0.01)
    if (product.type === 'piece') {
        requestedQty = Math.max(1, Math.round(requestedQty));
    } else {
        requestedQty = Math.max(0.01, parseFloat(requestedQty.toFixed(2)));
    }

    if (existingItem) {
        existingItem.quantity += requestedQty;
        // Round to 2 decimal places to avoid floating point issues
        if (product.type === 'kilo') {
            existingItem.quantity = parseFloat(existingItem.quantity.toFixed(2));
        }
    } else {
        cart.push({ ...product, quantity: requestedQty });
    }
    
    // Reset input to 1 after adding
    qtyInput.value = "1";
    
    updateCartUI(); 
}

/**
 * UPDATE QUANTITY:
 * Handles the logic for the + and - buttons.
 */
function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    // Use smaller increments for kilo items (0.10kg) and 1 for piece items
    const step = item.type === 'kilo' ? 0.1 : 1;
    let newQuantity = item.quantity + (change * step);
    
    // Constraint: Piece items must be whole numbers (min 1), Kilo can be decimal (min 0.01)
    if (item.type === 'piece') {
        newQuantity = Math.max(1, Math.round(newQuantity));
    } else {
        newQuantity = Math.max(0.01, parseFloat(newQuantity.toFixed(2)));
    }

    item.quantity = newQuantity;
    updateCartUI();
}

/**
 * MANAGE QUANTITY INPUT:
 * Handles manual typing in the cart quantity fields.
 */
function handleManualQtyChange(id, value) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    let newQty = parseFloat(value);
    
    // Handle invalid or empty input
    if (isNaN(newQty) || (item.type === 'piece' && newQty < 1) || (item.type === 'kilo' && newQty < 0.01)) {
        newQty = item.type === 'piece' ? 1 : 0.01;
    }

    // Enforce Requirements: Piece = Whole, Kilo = Decimal
    if (item.type === 'piece') {
        newQty = Math.round(newQty);
    } else {
        newQty = parseFloat(newQty.toFixed(2));
    }

    item.quantity = newQty;
    updateCartUI();
}

/**
 * UPDATE CART UI:
 * The "Brain" function that recalculates everything.
 */
function updateCartUI() {
    // Save to browser memory
    localStorage.setItem('palengke_cart', JSON.stringify(cart));
    
    // Update the counter in the header
    cartCount.innerText = cart.length;
    
    // Generate the HTML for the cart list
    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-header">
                <span>${item.name}</span>
                <span class="cart-item-subtotal">₱${(item.price * item.quantity).toFixed(2)}</span>
            </div>
            <div class="cart-item-details">
                ₱${item.price.toFixed(2)} per ${item.type}
            </div>
            <div class="cart-item-footer">
                <div class="quantity-controls">
                    <button class="quantity-btn decrease-qty" data-id="${item.id}">-</button>
                    <!-- Manual input for quantity in the cart -->
                    <input type="number" 
                           class="qty-edit-input" 
                           data-id="${item.id}" 
                           value="${item.type === 'kilo' ? item.quantity.toFixed(2) : item.quantity}" 
                           min="${item.type === 'piece' ? '1' : '0.01'}" 
                           step="${item.type === 'piece' ? '1' : '0.01'}"
                           inputmode="${item.type === 'piece' ? 'numeric' : 'decimal'}">
                    <button class="quantity-btn increase-qty" data-id="${item.id}">+</button>
                </div>
                <button class="btn btn-danger remove-item" data-id="${item.id}" style="padding: 2px 8px; font-size: 0.8rem;">Remove</button>
            </div>
        </div>
    `).join('');

    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    let finalTotal = subtotal;
    // ... (rest of function remains same)

    // DYNAMIC DELIVERY MESSAGE: Based on ₱300 threshold
    const threshold = 300;
    if (subtotal >= threshold) {
        deliveryMessage.innerText = "🎉 You qualify for FREE delivery!";
        deliveryMessage.style.color = "green";
    } else if (subtotal > 0) {
        const needed = threshold - subtotal;
        deliveryMessage.innerText = `Add ₱${needed.toFixed(2)} more to get FREE delivery!`;
        deliveryMessage.style.color = "#e67e22"; // Orange for awareness
    } else {
        deliveryMessage.innerText = "";
    }

    // BONUS: Apply 10% discount if total > 500
    if (subtotal > 500) {
        const discount = subtotal * 0.10;
        finalTotal = subtotal - discount;
        discountMessage.innerText = `10% Discount Applied: -₱${discount.toFixed(2)}`;
    } else {
        discountMessage.innerText = "";
    }

    grandTotalDisplay.innerText = `₱${finalTotal.toFixed(2)}`;
}

/**
 * VALIDATION LOGIC:
 * Checks if the user's input matches our rules before allowing checkout.
 */
function validateForm() {
    const name = document.getElementById('buyer-name').value;
    const email = document.getElementById('buyer-email').value;
    const mobile = document.getElementById('buyer-mobile').value;
    const address = document.getElementById('delivery-address').value;

    const nameError = document.getElementById('name-error');
    const emailError = document.getElementById('email-error');
    const mobileError = document.getElementById('mobile-error');
    const addressError = document.getElementById('address-error');

    // Clear previous errors
    nameError.innerText = ""; emailError.innerText = ""; mobileError.innerText = ""; addressError.innerText = "";

    let isValid = true;

    // REGEX: Special "codes" that describe text patterns
    const nameRegex = /^[A-Za-z\s]+$/; // Alphabetical letters and spaces only
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // Standard email pattern
    const mobileRegex = /^[0-9]+$/; // Numbers only

    if (name.trim() === "") {
        nameError.innerText = "Required"; isValid = false;
    } else if (!nameRegex.test(name)) {
        nameError.innerText = "Invalid Buyer Name. You should use Alphabetical letters only.";
        isValid = false;
    }

    if (email.trim() === "") {
        emailError.innerText = "Required"; isValid = false;
    } else if (!emailRegex.test(email)) {
        emailError.innerText = "Email address should check for valid email formats.";
        isValid = false;
    }

    if (mobile.trim() === "") {
        mobileError.innerText = "Required"; isValid = false;
    } else if (!mobileRegex.test(mobile)) {
        mobileError.innerText = "Mobile # should contain numerical numbers only.";
        isValid = false;
    } else if (!mobile.startsWith("09")) {
        mobileError.innerText = "Mobile # must start with 09 (e.g. 09123456789).";
        isValid = false;
    } else if (mobile.length !== 11) {
        mobileError.innerText = "Mobile # must be exactly 11 digits.";
        isValid = false;
    }

    if (address.trim() === "") {
        addressError.innerText = "Required"; isValid = false;
    }

    return isValid;
}

/**
 * NAVIGATION:
 * Helper to switch between different sections of the page.
 */
function showSection(sectionToShow) {
    [productLanding, checkoutSection, summarySection, successSection].forEach(s => s.classList.add('hidden'));
    sectionToShow.classList.remove('hidden');
    window.scrollTo(0, 0);
}

// SETUP EVENT LISTENERS: Connecting user actions (clicks/submits) to JS functions.
function setupEventListeners() {
    // Handling clicks on the product grid (using Event Delegation)
    productGrid.addEventListener('click', (e) => {
        if (e.target.classList.contains('add-to-cart-btn')) {
            const productId = parseInt(e.target.getAttribute('data-id'));
            addToCart(productId);
            openCart();
        }
    });

    document.getElementById('cart-toggle').onclick = openCart;
    document.getElementById('close-cart').onclick = closeCart;
    overlay.onclick = closeCart;

    // Sidebar actions: Increase, Decrease, Remove
    cartItemsContainer.addEventListener('click', (e) => {
        const id = parseInt(e.target.getAttribute('data-id'));
        if (e.target.classList.contains('increase-qty')) updateQuantity(id, 1);
        if (e.target.classList.contains('decrease-qty')) updateQuantity(id, -1);
        if (e.target.classList.contains('remove-item')) {
            cart = cart.filter(item => item.id !== id);
            updateCartUI();
        }
    });

    // Handle manual typing in the cart quantity input fields
    cartItemsContainer.addEventListener('change', (e) => {
        if (e.target.classList.contains('qty-edit-input')) {
            const id = parseInt(e.target.getAttribute('data-id'));
            handleManualQtyChange(id, e.target.value);
        }
    });

    document.getElementById('clear-cart-btn').onclick = () => { cart = []; updateCartUI(); };
    
    document.getElementById('checkout-btn').onclick = () => {
        if (cart.length === 0) { alert("Your cart is empty!"); return; }
        showSection(checkoutSection); closeCart();
    };

    // BACK TO CART: Returns from the checkout form to the landing page and opens the cart
    document.getElementById('back-to-cart').onclick = () => {
        showSection(productLanding);
        openCart();
    };

    checkoutForm.onsubmit = (e) => {
        e.preventDefault();
        if (validateForm()) {
            buyerDetails = {
                name: document.getElementById('buyer-name').value,
                email: document.getElementById('buyer-email').value,
                mobile: document.getElementById('buyer-mobile').value,
                address: document.getElementById('delivery-address').value
            };
            renderSummary();
            showSection(summarySection);
        }
    };

    document.getElementById('confirm-order').onclick = () => {
        showSection(successSection);
        cart = []; // Clear the cart state
        localStorage.removeItem('palengke_cart'); // Clear browser memory
        updateCartUI(); // Refresh UI
    };

    document.getElementById('return-home').onclick = () => {
        showSection(productLanding);
        checkoutForm.reset();
    };
}

function openCart() { cartSection.classList.add('open'); overlay.classList.add('show'); }
function closeCart() { cartSection.classList.remove('open'); overlay.classList.remove('show'); }

/**
 * RENDER SUMMARY:
 * Prepares the final table for the Order Summary section.
 */
function renderSummary() {
    const summaryDetails = document.getElementById('summary-details');
    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    let finalTotal = subtotal;
    let discountRow = "";

    if (subtotal > 500) {
        const discount = subtotal * 0.10;
        finalTotal = subtotal - discount;
        discountRow = `<div class="total-row"><span>Discount (10%):</span> <span>-₱${discount.toFixed(2)}</span></div>`;
    }

    summaryDetails.innerHTML = `
        <div class="summary-items">
            ${cart.map(item => `
                <div class="summary-item">
                    <span>${item.name} (${item.type === 'kilo' ? item.quantity.toFixed(2) : item.quantity} ${item.type})</span>
                    <span style="float: right;">₱${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('')}
        </div>
        <hr>
        <div class="total-row"><span>Subtotal:</span> <span>₱${subtotal.toFixed(2)}</span></div>
        ${discountRow}
        <div class="total-row"><span>Total Amount:</span> <span>₱${finalTotal.toFixed(2)}</span></div>
        <div class="buyer-summary">
            <h3>Buyer Details</h3>
            <p><strong>Name:</strong> ${buyerDetails.name}</p>
            <p><strong>Email:</strong> ${buyerDetails.email}</p>
            <p><strong>Mobile:</strong> ${buyerDetails.mobile}</p>
            <p><strong>Address:</strong> ${buyerDetails.address}</p>
        </div>
    `;
}
