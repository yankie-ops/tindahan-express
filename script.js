import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  onValue
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "PASTE_YOUR_REAL_API_KEY",
  authDomain: "PASTE_YOUR_REAL_AUTH_DOMAIN",
  databaseURL: "https://website-90259-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "PASTE_YOUR_REAL_PROJECT_ID",
  storageBucket: "PASTE_YOUR_REAL_STORAGE_BUCKET",
  messagingSenderId: "PASTE_YOUR_REAL_SENDER_ID",
  appId: "PASTE_YOUR_REAL_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

let products = [];
let cart = [];
let currentUser = null;

// ==========================================
// 2. PRODUCTS (Real-time sync from Firebase)
// ==========================================
function listenToProducts() {
  const productsRef = ref(db, "products");
  onValue(productsRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      products = Object.keys(data).map((key) => ({
        id: key,
        ...data[key]
      }));
    } else {
      products = [];
    }
    // Call your existing product rendering function here:
    if (typeof renderProducts === "function") renderProducts();
  });
}

// Optional: Run once in browser console to upload your initial hardcoded products array to Firebase
window.seedProductsToFirebase = async function (initialProducts) {
  for (const item of initialProducts) {
    const { id, ...productData } = item;
    await set(ref(db, `products/${id}`), productData);
  }
  console.log("Products uploaded to Firebase!");
};

// ==========================================
// 3. USERS (Register, Login, Logout & Auth State)
// ==========================================
window.registerUser = async function (name, email, password) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await set(ref(db, `users/${cred.user.uid}`), {
      name,
      email,
      createdAt: Date.now()
    });
    showToast("Account created!");
  } catch (err) {
    showToast(err.message);
  }
};

window.loginUser = async function (email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    showToast("Welcome back!");
  } catch (err) {
    showToast(err.message);
  }
};

window.logoutUser = async function () {
  await signOut(auth);
  cart = [];
  if (typeof updateCartUI === "function") updateCartUI();
  showToast("Logged out.");
};

onAuthStateChanged(auth, async (user) => {
  if (user) {
    const userSnap = await get(ref(db, `users/${user.uid}`));
    const profile = userSnap.exists() ? userSnap.val() : {};
    currentUser = {
      uid: user.uid,
      email: user.email,
      name: profile.name || user.email
    };
    await loadUserCart(user.uid);
  } else {
    currentUser = null;
    cart = JSON.parse(localStorage.getItem("guest_cart") || "[]");
    if (typeof updateCartUI === "function") updateCartUI();
  }
});

// ==========================================
// 4. CART (Synced per user in Firebase)
// ==========================================
async function loadUserCart(uid) {
  const cartSnap = await get(ref(db, `carts/${uid}`));
  cart = cartSnap.exists() ? cartSnap.val() : [];
  if (typeof updateCartUI === "function") updateCartUI();
}

async function saveCart() {
  if (currentUser) {
    await set(ref(db, `carts/${currentUser.uid}`), cart);
  } else {
    localStorage.setItem("guest_cart", JSON.stringify(cart));
  }
  if (typeof updateCartUI === "function") updateCartUI();
}

window.addToCart = async function (productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty: 1
    });
  }

  await saveCart();
  showToast(`${product.name} added to basket!`);
};

// ==========================================
// 5. CHECKOUT & ORDERS
// ==========================================
window.checkout = async function () {
  if (cart.length === 0) {
    showToast("Your basket is empty!");
    return;
  }

  if (!currentUser) {
    toggleCart();
    openLoginModal();
    showToast("Please log in first to place your order.");
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const newOrderRef = push(ref(db, "orders"));
  await set(newOrderRef, {
    userId: currentUser.uid,
    userName: currentUser.name,
    userEmail: currentUser.email,
    items: cart,
    total,
    status: "Pending",
    createdAt: Date.now()
  });

  // Clear cart in state and Firebase after placing order
  cart = [];
  await saveCart();
  toggleCart();
  showToast("Order placed successfully!");
};

// ==========================================
// 6. IMAGE PREVIEW MODAL (Exposed to window for HTML onclick)
// ==========================================
window.openImageModal = function (productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  document.getElementById("preview-cat").textContent = product.category;
  document.getElementById("preview-img").src = product.image;
  document.getElementById("preview-img").alt = product.name;
  document.getElementById("preview-title").textContent = product.name;
  document.getElementById("preview-price").textContent = `₱${product.price.toFixed(2)}`;

  const addBtn = document.getElementById("preview-add-btn");
  addBtn.onclick = () => {
    window.addToCart(product.id);
    window.closeImageModal();
  };

  document.getElementById("image-modal").classList.remove("hidden");
};

window.closeImageModal = function () {
  document.getElementById("image-modal").classList.add("hidden");
};

// Start listening to products on page load
listenToProducts();
```[cite: 1, 2, 4]

### How to Migrate Your Existing Products
If you already have a `const products = [...]` array in your current `script.js`, keep that array temporarily, open your website's browser DevTools Console (`F12`), and run `seedProductsToFirebase(oldProductsArray)` once—that will push all your existing items straight into your Realtime Database.

// Full Sari-Sari Store Product Catalog (save matching images inside `images/`)
const products = [
  // 1. Noodles & Canned (14 items)
  { id: 1, name: "Lucky Me! Pancit Canton – Regular", price: 16, category: "Noodles & Canned", image: "images/regular.jpg", popular: true },
  { id: 2, name: "Lucky Me! Pancit Canton – Kalamansi", price: 16, category: "Noodles & Canned", image: "images/canton-kalamansi.jpg", popular: false },
  { id: 3, name: "Lucky Me! Pancit Canton – Chilimansi", price: 16, category: "Noodles & Canned", image: "images/chilimansi.jpg", popular: true },
  { id: 4, name: "Lucky Me! Pancit Canton – Sweet & Spicy", price: 16, category: "Noodles & Canned", image: "images/sweet and spicy.jpg", popular: false },
  { id: 5, name: "Lucky Me! Pancit Canton – Extra Hot Chili", price: 16, category: "Noodles & Canned", image: "images/spicy.jpg", popular: false },
  { id: 6, name: "Lucky Me! Instant Mami – Chicken na Chicken", price: 13, category: "Noodles & Canned", image: "images/chicken.jpg", popular: false },
  { id: 7, name: "Lucky Me! Instant Mami – Beef na Beef", price: 13, category: "Noodles & Canned", image: "images/beef.jpg", popular: false },
  { id: 8, name: "Nissin Cup Noodles – Seafood", price: 28, category: "Noodles & Canned", image: "images/nissin-seafood.jpg", popular: false },
  { id: 9, name: "Nissin Cup Noodles – Spicy Hot Beef", price: 28, category: "Noodles & Canned", image: "images/nissin-spicy-beef.jpg", popular: false },
  { id: 10, name: "Mega Sardines – Tomato Sauce (Green - Regular)", price: 26, category: "Noodles & Canned", image: "images/mega-regular.webp", popular: false },
  { id: 11, name: "Mega Sardines – Tomato Sauce with Chili (Red - Hot)", price: 27, category: "Noodles & Canned", image: "images/mega-chili.jpg", popular: false },
  { id: 12, name: "Argentina Corned Beef – Regular (150g / 175g)", price: 42, category: "Noodles & Canned", image: "images/argentina-corned-beef.jpg", popular: false },
  { id: 13, name: "Century Tuna – Flakes in Oil", price: 38, category: "Noodles & Canned", image: "images/century-oil.webp", popular: false },
  { id: 14, name: "Century Tuna – Hot & Spicy", price: 39, category: "Noodles & Canned", image: "images/century-spicy.jpg", popular: false },

  // 2. Drinks & Coffee (14 items)
  { id: 15, name: "Nescafé Classic – Pure Black (2g stick)", price: 6, category: "Drinks & Coffee", image: "images/nescafe-classic.jpg", popular: false },
  { id: 16, name: "Nescafé 3-in-1 – Original", price: 10, category: "Drinks & Coffee", image: "images/nescafe-3in1-original.jpg", popular: false },
  { id: 17, name: "Nescafé 3-in-1 – Creamy White", price: 12, category: "Drinks & Coffee", image: "images/nescafe-creamy-white.webp", popular: true },
  { id: 18, name: "Nescafé 3-in-1 – Creamy Latte", price: 12, category: "Drinks & Coffee", image: "images/nescafe-creamy-latte.jpg", popular: false },
  { id: 19, name: "Kopiko – Blanca (Creamy)", price: 10, category: "Drinks & Coffee", image: "images/kopiko-blanca.jpg", popular: false },
  { id: 20, name: "Kopiko – Brown Coffee", price: 10, category: "Drinks & Coffee", image: "images/kopiko-brown.webp", popular: false },
  { id: 21, name: "Great Taste – White (Twin Pack)", price: 15, category: "Drinks & Coffee", image: "images/great-taste-white.jpg", popular: false },
  { id: 22, name: "Milo – Chocolate Malt Drink (24g sachet)", price: 12, category: "Drinks & Coffee", image: "images/milo-sachet.jpg", popular: false },
  { id: 23, name: "Bear Brand – Fortified Powdered Milk (33g swak pack)", price: 14, category: "Drinks & Coffee", image: "images/bear-brand.webp", popular: false },
  { id: 24, name: "C2 Cool & Clean – Apple Green Tea (230ml Solo)", price: 15, category: "Drinks & Coffee", image: "images/c2-apple.webp", popular: false },
  { id: 25, name: "C2 Cool & Clean – Lemon Green Tea (230ml Solo)", price: 15, category: "Drinks & Coffee", image: "images/c2-lemon.jpg", popular: false },
  { id: 26, name: "Coca-Cola – Original (Mismo 295ml / 1.5L)", price: 20, category: "Drinks & Coffee", image: "images/coca-cola.jpg", popular: true },
  { id: 27, name: "Sprite – Lemon-Lime (Mismo 295ml / 1.5L)", price: 20, category: "Drinks & Coffee", image: "images/sprite.jpg", popular: false },
  { id: 28, name: "Royal – Tru-Orange (Mismo 295ml / 1.5L)", price: 20, category: "Drinks & Coffee", image: "images/royal.jpg", popular: false },

  // 3. Snacks & Biscuits (14 items)
  { id: 29, name: "SkyFlakes Crackers – Plain (Single pack)", price: 10, category: "Snacks & Biscuits", image: "images/skyflakes-plain.jpg", popular: false },
  { id: 30, name: "SkyFlakes Cracker Sandwich – Condensada", price: 10, category: "Snacks & Biscuits", image: "images/skyflakes-condensada.webp", popular: false },
  { id: 31, name: "SkyFlakes Cracker Sandwich – Tsokolate", price: 10, category: "Snacks & Biscuits", image: "images/skyflakes-tsokolate.jpg", popular: false },
  { id: 32, name: "Fita Crackers – Plain", price: 9, category: "Snacks & Biscuits", image: "images/fita-plain.jpg", popular: false },
  { id: 33, name: "Rebisco Sandwich – Strawberry", price: 9, category: "Snacks & Biscuits", image: "images/rebisco-strawberry.jpg", popular: false },
  { id: 34, name: "Rebisco Sandwich – Chocolate", price: 9, category: "Snacks & Biscuits", image: "images/rebisco-chocolate.jpg", popular: false },
  { id: 35, name: "Hansel Crackers – Plain", price: 9, category: "Snacks & Biscuits", image: "images/hansel-plain.jpg", popular: false },
  { id: 36, name: "Hansel Crackers – Mocha", price: 9, category: "Snacks & Biscuits", image: "images/hansel-mocha.jpg", popular: false },
  { id: 37, name: "Piattos – Cheese", price: 18, category: "Snacks & Biscuits", image: "images/piattos-cheese.jpg", popular: true },
  { id: 38, name: "Piattos – Sour Cream & Onion", price: 18, category: "Snacks & Biscuits", image: "images/piattos-sour-cream.webp", popular: false },
  { id: 39, name: "Nova – Country Cheddar", price: 18, category: "Snacks & Biscuits", image: "images/nova-cheddar.webp", popular: false },
  { id: 40, name: "Chippy – Barbecue", price: 12, category: "Snacks & Biscuits", image: "images/chippy-bbq.jpg", popular: false },
  { id: 41, name: "Oishi Prawn Crackers – Regular (Plain)", price: 12, category: "Snacks & Biscuits", image: "images/oishi-plain.webp", popular: false },
  { id: 42, name: "Oishi Prawn Crackers – Spicy", price: 12, category: "Snacks & Biscuits", image: "images/oishi-spicy.jpg", popular: false },

  // 4. Desserts & Sweets (11 items)
  { id: 43, name: "Choc-Nut – Peanut Milk Chocolate (per piece)", price: 7, category: "Desserts & Sweets", image: "images/choc-nut.jpg", popular: false },
  { id: 44, name: "Ricoa Flat Tops – Milk Chocolate (per piece)", price: 6, category: "Desserts & Sweets", image: "images/flat-tops.webp", popular: false },
  { id: 45, name: "Cloud 9 – Classic (Caramel Peanut)", price: 13, category: "Desserts & Sweets", image: "images/cloud-9.jpg", popular: false },
  { id: 46, name: "Nissin Wafer – Chocolate", price: 10, category: "Desserts & Sweets", image: "images/wafer-chocolate.jpg", popular: false },
  { id: 47, name: "Nissin Wafer – Vanilla", price: 10, category: "Desserts & Sweets", image: "images/wafer-vanilla.webp", popular: false },
  { id: 48, name: "Oreo Cookies – Vanilla Creme (3-piece pack)", price: 12, category: "Desserts & Sweets", image: "images/oreo-vanilla.jpg", popular: false },
  { id: 49, name: "Oreo Cookies – Chocolate Creme (3-piece pack)", price: 12, category: "Desserts & Sweets", image: "images/oreo-chocolate.jpg", popular: false },
  { id: 50, name: "Selecta Cornetto – Classic Vanilla / Chocolate", price: 35, category: "Desserts & Sweets", image: "images/cornetto.jpg", popular: false },
  { id: 51, name: "Ice Candy – Mango", price: 10, category: "Desserts & Sweets", image: "images/ice-candy-mango.jpg", popular: false },
  { id: 52, name: "Ice Candy – Chocolate", price: 10, category: "Desserts & Sweets", image: "images/ice-candy-chocolate.jpg", popular: false },
  { id: 53, name: "Ice Candy – Buko Pandan", price: 10, category: "Desserts & Sweets", image: "images/ice-candy-buko-pandan.jpg", popular: false },

  // 5. Toiletries & Essentials (15 items)
  { id: 54, name: "Safeguard Bath Soap – Pure White", price: 25, category: "Essentials", image: "images/safeguard-white.jpg", popular: false },
  { id: 55, name: "Safeguard Bath Soap – Floral Pink", price: 25, category: "Essentials", image: "images/safeguard-pink.jpg", popular: false },
  { id: 56, name: "Silka Soap – Papaya (Orange)", price: 28, category: "Essentials", image: "images/silka-papaya.webp", popular: false },
  { id: 57, name: "Sunsilk Shampoo – Smooth & Manageable (Pink sachet)", price: 8, category: "Essentials", image: "images/sunsilk-pink.webp", popular: false },
  { id: 58, name: "Sunsilk Shampoo – Strong & Long (Green sachet)", price: 8, category: "Essentials", image: "images/sunsilk-green.jpg", popular: false },
  { id: 59, name: "Palmolive Naturals Shampoo – Intensive Moisture (Pink sachet)", price: 8, category: "Essentials", image: "images/palmolive-pink.jpg", popular: false },
  { id: 60, name: "Cream Silk Conditioner – Standout Straight (Pink sachet)", price: 8, category: "Essentials", image: "images/creamsilk-pink.webp", popular: false },
  { id: 61, name: "Colgate Toothpaste – Great Regular Flavor (sachet / small tube)", price: 12, category: "Essentials", image: "images/colgate-regular.webp", popular: false },
  { id: 62, name: "Closeup Toothpaste – Red Hot (sachet / small tube)", price: 12, category: "Essentials", image: "images/closeup-red.jpg", popular: false },
  { id: 63, name: "Surf Powder Detergent – Sun Fresh (Yellow twin sachet)", price: 15, category: "Essentials", image: "images/surf-yellow.webp", popular: false },
  { id: 64, name: "Surf Powder Detergent – Blossom Fresh (Pink twin sachet)", price: 15, category: "Essentials", image: "images/surf-pink.webp", popular: false },
  { id: 65, name: "Downy Fabric Conditioner – Sunrise Fresh (Blue sachet)", price: 8, category: "Essentials", image: "images/downy-blue.webp", popular: false },
  { id: 66, name: "Downy Fabric Conditioner – Garden Bloom (Pink sachet)", price: 8, category: "Essentials", image: "images/downy-pink.webp", popular: false },
  { id: 67, name: "Modess Sanitary Napkin – Non-Wing (Regular)", price: 32, category: "Essentials", image: "images/modess-nonwing.webp", popular: false },
  { id: 68, name: "Modess Sanitary Napkin – With Wings", price: 36, category: "Essentials", image: "images/modess-wings.webp", popular: false }
];

// Registered User Accounts (includes default demo accounts)
const defaultAccounts = {
  suki: "sari123",
  maria: "tindahan2026"
};

let accounts = JSON.parse(localStorage.getItem("sariSariAccounts")) || { ...defaultAccounts };
let cart = [];
let currentCategory = "All";
let currentUser = localStorage.getItem("sariSariUser") || null;
let selectedPaymentMethod = "GCash";
let isMusicPlaying = false;

// Initialize App
window.onload = () => {
  updateAuthUI();
  renderProducts(products.filter(p => p.popular), "featured-products");
  renderProducts(products, "shop-products");
  updateCartUI();
};

// Navigation Switching
function navigate(pageId) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.getElementById(`page-${pageId}`).classList.add("active");

  document.querySelectorAll(".nav-links a").forEach(link => link.classList.remove("active"));
  document.getElementById(`nav-${pageId}`).classList.add("active");
  window.scrollTo(0, 0);
}

// Render Product Cards
function renderProducts(list, containerId) {
  const container = document.getElementById(containerId);
  if (list.length === 0) {
    container.innerHTML = `<p>No products found matching your search.</p>`;
    return;
  }

  container.innerHTML = list.map(product => `
    <div class="product-card">
      <div>
        <div class="product-img-box">
          <img src="${product.image}" alt="${product.name}" class="product-img" onerror="this.src='https://placehold.co/240x120?text=No+Image'">
        </div>
        <span class="product-cat">${product.category}</span>
        <h4 class="product-title">${product.name}</h4>
      </div>
      <div class="product-bottom">
        <span class="product-price">₱${product.price.toFixed(2)}</span>
        <button class="btn-primary" onclick="addToCart(${product.id})">+ Add</button>
      </div>
    </div>
  `).join("");
}

// Category & Search Filtering
function setCategory(category, btnElement) {
  currentCategory = category;
  document.querySelectorAll(".cat-btn").forEach(btn => btn.classList.remove("active"));
  btnElement.classList.add("active");
  filterProducts();
}

function filterProducts() {
  const query = document.getElementById("search-input").value.toLowerCase();
  const filtered = products.filter(p => {
    const matchesCat = currentCategory === "All" || p.category === currentCategory;
    const matchesSearch = p.name.toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });
  renderProducts(filtered, "shop-products");
}

// Cart Functions
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  const existing = cart.find(item => item.id === productId);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }

  updateCartUI();
  showToast(`Added ${product.name} to basket!`);
}

function changeQty(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById("cart-count");
  const itemsEl = document.getElementById("cart-items");
  const subtotalEl = document.getElementById("cart-subtotal");
  const deliveryEl = document.getElementById("cart-delivery");
  const totalEl = document.getElementById("cart-total");

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  countEl.textContent = totalItems;

  if (cart.length === 0) {
    itemsEl.innerHTML = `<p class="empty-msg">Your basket is empty.</p>`;
    subtotalEl.textContent = "₱0.00";
    deliveryEl.textContent = "₱0.00";
    totalEl.textContent = "₱0.00";
    return;
  }

  itemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <img src="${item.image}" alt="${item.name}" class="cart-thumb" onerror="this.src='https://placehold.co/42x42?text=Img'">
        <div>
          <strong>${item.name}</strong>
          <div style="font-size: 0.85rem; color: #666;">₱${item.price} each</div>
        </div>
      </div>
      <div class="qty-controls">
        <button onclick="changeQty(${item.id}, -1)">-</button>
        <span>${item.qty}</span>
        <button onclick="changeQty(${item.id}, 1)">+</button>
      </div>
    </div>
  `).join("");

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const delivery = subtotal >= 150 ? 0 : 15;
  const total = subtotal + delivery;

  subtotalEl.textContent = `₱${subtotal.toFixed(2)}`;
  deliveryEl.textContent = delivery === 0 ? "FREE" : `₱${delivery.toFixed(2)}`;
  totalEl.textContent = `₱${total.toFixed(2)}`;
}

function toggleCart() {
  document.getElementById("cart-drawer").classList.toggle("open");
  document.getElementById("cart-overlay").classList.toggle("hidden");
}

// Online & COD Payment Selection
function selectPayment(method, btnElement) {
  selectedPaymentMethod = method;
  document.querySelectorAll(".pay-btn").forEach(btn => btn.classList.remove("active"));
  btnElement.classList.add("active");

  const fieldsEl = document.getElementById("online-payment-fields");
  const hintEl = document.getElementById("pay-instructions");
  const mobileInput = document.getElementById("pay-mobile");
  const refInput = document.getElementById("pay-ref");

  if (method === "COD") {
    fieldsEl.classList.add("hidden");
    mobileInput.value = "";
    refInput.value = "";
    return;
  }

  fieldsEl.classList.remove("hidden");
  if (method === "GCash") {
    hintEl.innerHTML = `Send total to Store GCash: <strong>0917-555-0199</strong>`;
    mobileInput.placeholder = "Your GCash Number (09XXXXXXXXX)";
  } else if (method === "Maya") {
    hintEl.innerHTML = `Send total to Store Maya: <strong>0918-555-0199</strong>`;
    mobileInput.placeholder = "Your Maya Number (09XXXXXXXXX)";
  } else {
    hintEl.innerHTML = `Scan Store QR Ph code at counter/chat • Merchant: <strong>Tindahan Express</strong>`;
    mobileInput.placeholder = "Your Bank / Wallet Number (09XXXXXXXXX)";
  }
}

// Checkout with Location & Payment Validation
function checkout() {
  if (cart.length === 0) {
    showToast("Your basket is empty!");
    return;
  } 
  
  if (!currentUser) {
    toggleCart();
    openLoginModal();
    showToast("Please log in first to place your order.");
    return;
  }

  const purok = document.getElementById("delivery-purok").value;
  const streetLandmark = document.getElementById("delivery-address").value.trim();

  if (!purok || !streetLandmark) {
    showToast("Please select your Purok/Barangay and enter your street or landmark.");
    return;
  }

  const fullAddress = `${streetLandmark}, ${purok}`;
  let paymentSummary = "Cash on Delivery (COD)";

  if (selectedPaymentMethod !== "COD") {
    const mobile = document.getElementById("pay-mobile").value.trim();
    const refNo = document.getElementById("pay-ref").value.trim();

    if (!mobile || !refNo) {
      showToast(`Please enter your mobile number and ${selectedPaymentMethod} reference no.`);
      return;
    }
    paymentSummary = `${selectedPaymentMethod} (Ref: ${refNo}, From: ${mobile})`;
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const delivery = subtotal >= 150 ? 0 : 15;
  const total = subtotal + delivery;

  alert(
    `Salamat, ${currentUser}!\n` +
    `Deliver To: ${fullAddress}\n` +
    `Total: ₱${total.toFixed(2)}\n` +
    `Payment: ${paymentSummary}\n\n` +
    `Your Sari-Sari order is now on its way!`
  );

  cart = [];
  document.getElementById("delivery-purok").value = "";
  document.getElementById("delivery-address").value = "";
  document.getElementById("pay-mobile").value = "";
  document.getElementById("pay-ref").value = "";
  updateCartUI();
  toggleCart();
}

// Authentication (Log In, Sign Up & Log Out)
function switchAuthTab(tab) {
  clearAuthForms();
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const tabLogin = document.getElementById("tab-login");
  const tabSignup = document.getElementById("tab-signup");

  if (tab === "login") {
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
  } else {
    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");
    tabLogin.classList.remove("active");
    tabSignup.classList.add("active");
  }
}

function openLoginModal() {
  switchAuthTab("login");
  document.getElementById("login-modal").classList.remove("hidden");
}

function closeLoginModal() {
  clearAuthForms();
  document.getElementById("login-modal").classList.add("hidden");
}

function clearAuthForms() {
  const inputIds = [
    "login-username",
    "login-password",
    "signup-username",
    "signup-password",
    "signup-confirm"
  ];
  inputIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  ["login-error", "signup-error"].forEach(id => {
    const err = document.getElementById(id);
    if (err) {
      err.textContent = "";
      err.classList.add("hidden");
    }
  });
}

function handleSignup(event) {
  event.preventDefault();
  const username = document.getElementById("signup-username").value.trim().toLowerCase();
  const password = document.getElementById("signup-password").value;
  const confirm = document.getElementById("signup-confirm").value;
  const errorEl = document.getElementById("signup-error");

  if (username.length < 3) {
    errorEl.textContent = "Username must be at least 3 characters.";
    errorEl.classList.remove("hidden");
    return;
  }

  if (accounts[username]) {
    errorEl.textContent = "That username is already taken. Please choose another.";
    errorEl.classList.remove("hidden");
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = "Password must be at least 6 characters.";
    errorEl.classList.remove("hidden");
    return;
  }

  if (password !== confirm) {
    errorEl.textContent = "Passwords do not match.";
    errorEl.classList.remove("hidden");
    return;
  }

  accounts[username] = password;
  localStorage.setItem("sariSariAccounts", JSON.stringify(accounts));

  currentUser = username;
  localStorage.setItem("sariSariUser", currentUser);
  updateAuthUI();
  closeLoginModal();
  showToast(`Account created! Welcome, ${currentUser}!`);
}

function handleLogin(event) {
  event.preventDefault();
  const userInput = document.getElementById("login-username");
  const passInput = document.getElementById("login-password");
  const errorEl = document.getElementById("login-error");

  const username = userInput.value.trim().toLowerCase();
  const password = passInput.value;

  if (!accounts[username] || accounts[username] !== password) {
    passInput.value = "";
    passInput.focus();
    errorEl.textContent = "Incorrect username or password. Please try again.";
    errorEl.classList.remove("hidden");
    return;
  }

  currentUser = username;
  localStorage.setItem("sariSariUser", currentUser);
  updateAuthUI();
  closeLoginModal();
  showToast(`Welcome back, ${currentUser}!`);
}

function logout() {
  currentUser = null;
  localStorage.removeItem("sariSariUser");
  clearAuthForms();
  updateAuthUI();
  showToast("You have logged out.");
}

function updateAuthUI() {
  const loggedOutDiv = document.getElementById("auth-logged-out");
  const loggedInDiv = document.getElementById("auth-logged-in");
  const nameDisplay = document.getElementById("user-name-display");

  if (currentUser) {
    loggedOutDiv.classList.add("hidden");
    loggedInDiv.classList.remove("hidden");
    nameDisplay.textContent = currentUser;
  } else {
    loggedOutDiv.classList.remove("hidden");
    loggedInDiv.classList.add("hidden");
  }
}

// Optional Background Music Toggle (Off by default)
function toggleMusic() {
  const audio = document.getElementById("bg-music");
  const btn = document.getElementById("music-btn");

  if (!audio) return;

  if (isMusicPlaying) {
    audio.pause();
    isMusicPlaying = false;
    btn.textContent = "🔇 Music: OFF";
    btn.classList.remove("playing");
  } else {
    audio.volume = 0.25;
    audio.play()
      .then(() => {
        isMusicPlaying = true;
        btn.textContent = "🎵 Music: ON";
        btn.classList.add("playing");
      })
      .catch(() => {
        showToast("Add an MP3 file at music/bg-music.mp3 to play music.");
      });
  }
}

// Contact Form Handler
function handleContactSubmit(event) {
  event.preventDefault();
  showToast("Message sent to Tindahan Express! We will reply shortly.");
  event.target.reset();
}

// Toast Helper
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2800);
}