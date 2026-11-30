
// ==========================================
// ZEPTO PROFESSIONAL WEBSITE - COMPLETE FIXED APP.JS
// ==========================================

// SUPABASE CONFIGURATION
const SUPABASE_URL = "https://wzkvxcapeckqwoibhmik.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_v0uidCtB7EALagvQExBaXQ_oGtJefR1";

const supabaseClient = window.supabase?.createClient
    ? window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )
    : null;

// ==========================================
// GLOBAL VARIABLES
// ==========================================

let products = [];
let cart = {};
let selectedCategory = "All";
let toastTimer;

const $ = id => document.getElementById(id);

const categoryEmojis = {
    "Dairy & Breakfast": "🥛",
    "Snacks": "🍟",
    "Fruits & Vegetables": "🥑",
    "Cold Drinks": "🥤",
    "Cooking Essentials": "🍚"
};

// ==========================================
// SAFE EVENT LISTENERS
// ==========================================

function bind(id, event, callback) {
    const element = $(id);

    if (element) {
        element.addEventListener(event, callback);
    } else {
        console.warn(`Element #${id} not found`);
    }
}

// ==========================================
// HTML ESCAPE
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ==========================================
// TOAST NOTIFICATION
// ==========================================

function showToast(message) {
    const toast = $("toast");

    if (!toast) {
        console.log(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// ==========================================
// MODALS
// ==========================================

function openModal(id) {
    const modal = $(id);

    if (!modal) return;

    modal.classList.remove("hidden");
    modal.classList.add("show");
}

function closeModal(id) {
    const modal = $(id);

    if (!modal) return;

    modal.classList.remove("show");
    modal.classList.add("hidden");
}

// ==========================================
// LOAD PRODUCTS FROM SUPABASE
// ==========================================

async function loadProducts() {
    const grid = $("productGrid");

    if (!supabaseClient) {
        console.error("Supabase client is not initialized.");
        showToast("Check your Supabase connection.");
        return;
    }

    if (grid) {
        grid.innerHTML = "<p>Loading products...</p>";
    }

    try {
        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .order("id", { ascending: true });

        if (error) throw error;

        console.log("Products received from Supabase:", data);

        if (!data || data.length === 0) {
            products = [];

            if (grid) {
                grid.innerHTML = "";
            }

            renderNav();
            renderCategories();
            renderChips();
            renderProducts();
            refreshCart();

            showToast("No products found in database.");
            return;
        }

        products = data
            .filter(p => p.is_available !== false)
            .map(p => ({
                id: p.id,
                name: p.name || "Unnamed Product",
                description: p.description || "",
                price: Number(p.price) || 0,
                originalPrice: Number(p.original_price ?? p.price) || 0,
                category: p.category || "Other",
                image: p.image_url || "",
                badge: p.badge || ""
            }));

        const status = $("status");

        if (status) {
            status.textContent = `${products.length} products loaded`;
        }

        renderNav();
        renderCategories();
        renderChips();
        renderProducts();
        refreshCart();

        console.log(`${products.length} products displayed`);

    } catch (error) {
        console.error("Product loading error:", error);

        if (grid) {
            grid.innerHTML = `
                <p class="error-message">
                    Unable to load products.
                </p>
            `;
        }

        showToast(error.message || "Could not load products.");
    }
}

// ==========================================
// GET CATEGORIES
// ==========================================

function getCategories() {
    return [
        "All",
        ...new Set(products.map(p => p.category))
    ];
}

// ==========================================
// SELECT CATEGORY
// ==========================================

function selectCategory(category) {
    selectedCategory = category;

    renderNav();
    renderCategories();
    renderChips();
    renderProducts();
}

// ==========================================
// TOP CATEGORY NAVIGATION
// ==========================================

function renderNav() {
    const nav = $("categoryNav");

    if (!nav) return;

    nav.innerHTML = getCategories().map(category => `
        <button
            type="button"
            class="nav-cat ${selectedCategory === category ? "active" : ""}"
            data-category="${escapeHTML(category)}">

            <span>${categoryEmojis[category] || "🛍️"}</span>
            ${escapeHTML(category)}

        </button>
    `).join("");

    nav.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => {
            selectCategory(button.dataset.category);
        });
    });
}

// ==========================================
// CATEGORY CARDS
// ==========================================

function renderCategories() {
    const grid = $("categoryGrid");

    if (!grid) return;

    const categories = getCategories().filter(c => c !== "All");

    grid.innerHTML = categories.map(category => `
        <button
            type="button"
            class="category-card ${selectedCategory === category ? "active" : ""}"
            data-category="${escapeHTML(category)}">

            <div class="cat-img">
                ${categoryEmojis[category] || "🛍️"}
            </div>

            <b>${escapeHTML(category)}</b>

            <small>
                ${products.filter(p => p.category === category).length}
                products
            </small>

        </button>
    `).join("");

    grid.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => {
            selectCategory(button.dataset.category);

            $("products")?.scrollIntoView({
                behavior: "smooth"
            });
        });
    });
}

// ==========================================
// CATEGORY FILTER CHIPS
// ==========================================

function renderChips() {
    const chips = $("chips");

    if (!chips) return;

    chips.innerHTML = getCategories().map(category => `
        <button
            type="button"
            class="chip ${selectedCategory === category ? "active" : ""}"
            data-category="${escapeHTML(category)}">

            ${escapeHTML(category)}

        </button>
    `).join("");

    chips.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => {
            selectCategory(button.dataset.category);
        });
    });
}

// ==========================================
// PRODUCT SEARCH AND SORT
// ==========================================

function renderProducts() {
    const grid = $("productGrid");

    if (!grid) return;

    const searchTerm = (
        $("search")?.value || ""
    ).toLowerCase().trim();

    let filtered = products.filter(product => {

        const categoryMatch =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const searchMatch =
            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm);

        return categoryMatch && searchMatch;
    });

    const sort = $("sort")?.value || "default";

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
        filtered.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    const heading = $("productHeading");

    if (heading) {
        heading.textContent =
            selectedCategory === "All"
                ? "Popular Products"
                : selectedCategory;
    }

    const noResults = $("noResults");

    if (noResults) {
        noResults.classList.toggle(
            "hidden",
            filtered.length !== 0
        );
    }

    grid.innerHTML = filtered.map(product => {

        const quantity = cart[product.id] || 0;

        return `
            <article class="product-card">

                <div class="product-image">

                    ${product.image ? `
                        <img
                            src="${escapeHTML(product.image)}"
                            alt="${escapeHTML(product.name)}"
                            loading="lazy"
                            onerror="this.style.display='none'">
                    ` : `
                        <span>🛍️</span>
                    `}

                    ${product.badge ? `
                        <span class="discount">
                            ${escapeHTML(product.badge)}
                        </span>
                    ` : ""}

                </div>

                <div class="product-meta">

                    <small>
                        ${escapeHTML(product.category)}
                    </small>

                    <h3>
                        ${escapeHTML(product.name)}
                    </h3>

                    <div class="unit">
                        ${escapeHTML(product.description)}
                    </div>

                    <div class="product-foot">

                        <div class="price">
                            ₹${product.price.toFixed(2)}

                            ${product.originalPrice > product.price ? `
                                <del>
                                    ₹${product.originalPrice.toFixed(2)}
                                </del>
                            ` : ""}

                        </div>

                        ${quantity === 0 ? `
                            <button
                                type="button"
                                class="add"
                                data-action="add"
                                data-id="${escapeHTML(product.id)}">
                                ADD
                            </button>
                        ` : `
                            <div class="qty">

                                <button
                                    type="button"
                                    data-action="minus"
                                    data-id="${escapeHTML(product.id)}">
                                    −
                                </button>

                                <span>${quantity}</span>

                                <button
                                    type="button"
                                    data-action="plus"
                                    data-id="${escapeHTML(product.id)}">
                                    +
                                </button>

                            </div>
                        `}

                    </div>

                </div>

            </article>
        `;
    }).join("");
}

// ==========================================
// CART CALCULATIONS
// ==========================================

function getCartCount() {
    return Object.values(cart).reduce(
        (sum, quantity) => sum + quantity,
        0
    );
}

function getSubtotal() {
    return products.reduce((total, product) => {
        return total +
            product.price * (cart[product.id] || 0);
    }, 0);
}

function getDeliveryFee() {
    if (getCartCount() === 0) return 0;

    return getSubtotal() >= 199 ? 0 : 20;
}

// ==========================================
// ADD TO CART
// ==========================================

function addToCart(id) {
    const product = products.find(p => p.id == id);

    if (!product) return;

    cart[id] = (cart[id] || 0) + 1;

    refreshCart();
    renderProducts();

    showToast(`${product.name} added to cart`);
}

// ==========================================
// CHANGE QUANTITY
// ==========================================

function changeQuantity(id, amount) {
    if (!cart[id]) return;

    cart[id] += amount;

    if (cart[id] <= 0) {
        delete cart[id];
    }

    refreshCart();
    renderProducts();
}

// ==========================================
// PRODUCT BUTTON EVENTS
// ==========================================

function handleProductAction(event) {
    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) return;

    const id = button.dataset.id;

    if (
        button.dataset.action === "add" ||
        button.dataset.action === "plus"
    ) {
        addToCart(id);
    }

    if (button.dataset.action === "minus") {
        changeQuantity(id, -1);
    }
}

bind("productGrid", "click", handleProductAction);
bind("cartList", "click", handleProductAction);

// ==========================================
// REFRESH CART
// ==========================================

function refreshCart() {
    const count = getCartCount();
    const subtotal = getSubtotal();
    const delivery = getDeliveryFee();
    const total = subtotal + delivery;

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    setText("cartCount", count);
    setText("cartItemsCount", `${count} items`);
    setText("itemTotal", `₹${subtotal.toFixed(2)}`);
    setText(
        "delivery",
        delivery === 0 ? "FREE" : `₹${delivery}`
    );
    setText("grandTotal", `₹${total.toFixed(2)}`);
    setText("modalTotal", `₹${total.toFixed(2)}`);

    const list = $("cartList");

    if (list) {
        if (count === 0) {
            list.innerHTML = `
                <div class="cart-empty">
                    <span>🛒</span>
                    <h3>Your cart is empty</h3>
                    <p>Add products to start shopping.</p>
                </div>
            `;
        } else {
            list.innerHTML = products
                .filter(p => cart[p.id])
                .map(p => `
                    <div class="cart-row">

                        ${p.image ? `
                            <img
                                src="${escapeHTML(p.image)}"
                                alt="${escapeHTML(p.name)}">
                        ` : `<span>🛍️</span>`}

                        <div>
                            <h4>${escapeHTML(p.name)}</h4>

                            <small>
                                ₹${p.price.toFixed(2)} each
                            </small>

                            <div class="qty">

                                <button
                                    type="button"
                                    data-action="minus"
                                    data-id="${escapeHTML(p.id)}">
                                    −
                                </button>

                                <span>${cart[p.id]}</span>

                                <button
                                    type="button"
                                    data-action="plus"
                                    data-id="${escapeHTML(p.id)}">
                                    +
                                </button>

                            </div>
                        </div>

                        <strong>
                            ₹${(p.price * cart[p.id]).toFixed(2)}
                        </strong>

                    </div>
                `).join("");
        }
    }

    $("cartBottom")?.classList.toggle(
        "hidden",
        count === 0
    );
}

// ==========================================
// OPEN AND CLOSE CART
// ==========================================

function openCart() {
    $("cartPanel")?.classList.add("open");

    $("shade")?.classList.remove("hidden");
    $("shade")?.classList.add("show");
}

function closeCart() {
    $("cartPanel")?.classList.remove("open");

    $("shade")?.classList.remove("show");
    $("shade")?.classList.add("hidden");
}

bind("openCart", "click", openCart);
bind("closeCart", "click", closeCart);
bind("shade", "click", closeCart);

// ==========================================
// SEARCH
// ==========================================

bind("search", "input", renderProducts);
bind("sort", "change", renderProducts);

// CTRL + K SEARCH SHORTCUT

document.addEventListener("keydown", event => {

    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {
        event.preventDefault();
        $("search")?.focus();
    }

});

// ==========================================
// LOCATION SELECTOR
// ==========================================

bind("locationBtn", "click", () => {

    const current = $("locationText")?.textContent || "";

    const location = prompt(
        "Enter your delivery location:",
        current === "Select your location" ? "" : current
    );

    if (location && location.trim()) {

        const locationText = $("locationText");

        if (locationText) {
            locationText.textContent = location.trim();
        }

        showToast("Delivery location updated");
    }

});

// ==========================================
// ACCOUNT LOGIN - SUPABASE AUTH
// ==========================================

bind("accountBtn", "click", () => {
    openModal("loginModal");
});

bind("loginForm", "submit", async event => {

    event.preventDefault();

    const form = event.currentTarget;

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;

    if (!supabaseClient) {
        showToast("Supabase is not connected.");
        return;
    }

    const button = form.querySelector(
        'button[type="submit"]'
    );

    const originalText = button
        ? button.textContent
        : "Login";

    if (button) {
        button.disabled = true;
        button.textContent = "Logging in...";
    }

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        closeModal("loginModal");
        form.reset();

        showToast("Login successful!");

        console.log("Logged in user:", data.user);

    } catch (error) {

        console.error("Login error:", error);

        showToast(error.message || "Login failed.");

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }

    }

});

// ==========================================
// ANONYMOUS CHECKOUT SESSION
// ==========================================

async function ensureSession() {

    if (!supabaseClient) {
        throw new Error("Supabase is not connected.");
    }

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {
        return data.session;
    }

    const result =
        await supabaseClient.auth.signInAnonymously();

    if (result.error) {
        throw result.error;
    }

    return result.data.session;
}

// ==========================================
// CHECKOUT
// ==========================================

bind("checkoutBtn", "click", () => {

    if (getCartCount() === 0) {
        showToast("Your cart is empty");
        return;
    }

    closeCart();
    openModal("checkoutModal");

});

// ==========================================
// PLACE ORDER
// ==========================================

bind("checkoutForm", "submit", async event => {

    event.preventDefault();

    if (getCartCount() === 0) {
        showToast("Your cart is empty");
        return;
    }

    if (!supabaseClient) {
        showToast("Supabase is not connected.");
        return;
    }

    const form = event.currentTarget;

    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const address = form.elements.address.value.trim();
    const payment = form.elements.payment.value;

    if (!/^[0-9]{10}$/.test(phone)) {
        showToast("Enter a valid 10-digit mobile number");
        return;
    }

    if (!name || !address || !payment) {
        showToast("Please fill all delivery details");
        return;
    }

    const button = form.querySelector(
        'button[type="submit"]'
    );

    const originalText = button
        ? button.textContent
        : "Place Order";

    if (button) {
        button.disabled = true;
        button.textContent = "Placing order...";
    }

    const items = Object.entries(cart).map(
        ([id, quantity]) => ({
            product_id: Number(id),
            quantity: Number(quantity)
        })
    );

    try {

        await ensureSession();

        const { data: orderId, error } =
            await supabaseClient.rpc("place_order", {
                p_customer_name: name,
                p_customer_phone: phone,
                p_delivery_address: address,
                p_items: items
            });

        if (error) throw error;

        if (!orderId) {
            throw new Error("Order ID was not returned");
        }

        const orderIdElement = $("orderId");

        if (orderIdElement) {
            orderIdElement.textContent = orderId;
        }

        cart = {};

        refreshCart();
        renderProducts();

        closeModal("checkoutModal");
        openModal("successModal");

        form.reset();

        await loadProducts();

        showToast("Order placed successfully!");

    } catch (error) {

        console.error("Order error:", error);

        showToast(
            error.message || "Order could not be placed"
        );

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }

    }

});

// ==========================================
// SUCCESS MODAL
// ==========================================

bind("doneBtn", "click", () => {
    closeModal("successModal");
});

// ==========================================
// ADMIN PANEL
// ==========================================

bind("adminBtn", "click", event => {

    event.preventDefault();

    openModal("adminModal");

});

// ==========================================
// FOOTER LINKS
// ==========================================

bind("aboutBtn", "click", event => {

    event.preventDefault();

    showToast("Welcome to the Zepto website project!");

});

bind("helpBtn", "click", event => {

    event.preventDefault();

    showToast("Customer support: Help section");

});

bind("ordersBtn", "click", event => {

    event.preventDefault();

    showToast("Please log in to access your order history.");

});

// ==========================================
// ESC KEY CLOSE
// ==========================================

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeCart();

        [
            "loginModal",
            "checkoutModal",
            "successModal",
            "adminModal"
        ].forEach(closeModal);

    }

});

// ==========================================
// START WEBSITE
// ==========================================

function initializeWebsite() {

    console.log("Zepto website started successfully");

    renderNav();
    renderCategories();
    renderChips();
    refreshCart();

    loadProducts();

}

// ==========================================
// DOM CONTENT LOADED
// ==========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeWebsite
    );

} else {

    initializeWebsite();

}

// ==========================================
// END OF ZEPTO APP.JS
// ==========================================
