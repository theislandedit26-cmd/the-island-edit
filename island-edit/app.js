// app.js — storefront logic. No build tools, no framework: fetch + render.
// Products come from products.json, compiled by build.js from the markdown
// files under content/products/ (the ones edited via /admin).

const CART_KEY = "island-edit-cart-v1";
let PRODUCTS = [];
let ACTIVE_CATEGORY = "all";

const CATEGORY_CLASS = {
  "Phone Mirrors & Cases": "cat-mirrors",
  "Content Creator Gadgets": "cat-gadgets",
  "Makeup Brushes & Tools": "cat-brushes",
  "Jewelry Finds": "cat-jewelry",
  "Jellycats & Plushies": "cat-plushies",
};

const els = {
  categoryPills: document.getElementById("category-pills"),
  catalog: document.getElementById("catalog"),
  cartToggle: document.getElementById("cart-toggle"),
  cartCount: document.getElementById("cart-count"),
  cartDrawer: document.getElementById("cart-drawer"),
  cartScrim: document.getElementById("cart-scrim"),
  cartClose: document.getElementById("cart-close"),
  cartItems: document.getElementById("cart-items"),
  cartSubtotal: document.getElementById("cart-subtotal"),
  packagingNote: document.getElementById("packaging-note"),
  checkoutBtn: document.getElementById("checkout-btn"),
  checkoutError: document.getElementById("checkout-error"),
  modal: document.getElementById("product-modal"),
  modalPanel: document.getElementById("product-modal-panel"),
  modalScrim: document.getElementById("product-modal-scrim"),
};

function money(amount, currency = "eur") {
  return new Intl.NumberFormat("en-MT", { style: "currency", currency }).format(amount);
}

function categoryClass(category) {
  return CATEGORY_CLASS[category] || "cat-other";
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCart();
}

function addToCart(slug, qty = 1) {
  const cart = loadCart();
  const existing = cart.find((line) => line.slug === slug);
  if (existing) existing.qty += qty;
  else cart.push({ slug, qty });
  saveCart(cart);
  openCart();
}

function updateQty(slug, delta) {
  const cart = loadCart();
  const line = cart.find((l) => l.slug === slug);
  if (!line) return;
  line.qty += delta;
  saveCart(cart.filter((l) => l.qty > 0));
}

function removeLine(slug) {
  saveCart(loadCart().filter((l) => l.slug !== slug));
}

function cartTotalItems(cart) {
  return cart.reduce((sum, l) => sum + l.qty, 0);
}

/* ---------- Category pills ---------- */

function renderCategoryPills() {
  const categories = [...new Set(PRODUCTS.map((p) => p.category).filter(Boolean))];

  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.dataset.category = cat;
    btn.textContent = cat;
    btn.addEventListener("click", () => setActiveCategory(cat));
    els.categoryPills.appendChild(btn);
  });

  els.categoryPills.querySelector('[data-category="all"]').addEventListener("click", () => setActiveCategory("all"));
}

function setActiveCategory(cat) {
  ACTIVE_CATEGORY = cat;
  [...els.categoryPills.children].forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === cat);
  });
  renderCatalog();
}

/* ---------- Rendering ---------- */

function renderCatalog() {
  const visible = ACTIVE_CATEGORY === "all"
    ? PRODUCTS
    : PRODUCTS.filter((p) => p.category === ACTIVE_CATEGORY);

  if (!visible.length) {
    els.catalog.innerHTML = `<p class="empty-note">Nothing here yet — add products from /admin.</p>`;
    return;
  }

  els.catalog.innerHTML = "";
  visible.forEach((p) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View ${p.name}`);

    const img = p.images && p.images[0] ? p.images[0] : "";

    card.innerHTML = `
      ${img ? `<img class="product-photo" src="${img}" alt="${p.name}" loading="lazy" />` : `<div class="product-photo"></div>`}
      <span class="price-tag">${money(p.price, p.currency)}</span>
      ${!p.in_stock ? `<span class="out-of-stock-flag">Sold out</span>` : ""}
      <div class="product-body">
        ${p.category ? `<span class="category-tag ${categoryClass(p.category)}">${p.category}</span>` : ""}
        <h3 class="product-name">${p.name}</h3>
      </div>
      ${p.editor_note ? `<div class="editor-sticker">${p.editor_note}</div>` : ""}
    `;

    const open = () => openProductModal(p);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });

    els.catalog.appendChild(card);
  });
}

function openProductModal(p) {
  let qty = 1;
  const img = p.images && p.images[0] ? p.images[0] : "";

  els.modalPanel.innerHTML = `
    <button class="modal-close" id="modal-close" aria-label="Close">×</button>
    <div class="modal-media">
      ${p.video
        ? `<video src="${p.video}" controls poster="${img}"></video>`
        : img
          ? `<img src="${img}" alt="${p.name}" />`
          : ""
      }
    </div>
    <div class="modal-info">
      ${p.category ? `<span class="category-tag ${categoryClass(p.category)}">${p.category}</span>` : ""}
      <h2>${p.name}</h2>
      <div class="modal-price">${money(p.price, p.currency)}</div>
      ${p.editor_note ? `<span class="modal-note">${p.editor_note}</span>` : ""}
      <p class="modal-desc">${p.description || ""}</p>
      ${p.in_stock ? `
        <div class="qty-row">
          <button id="modal-qty-down" aria-label="Decrease quantity">−</button>
          <span id="modal-qty-val">1</span>
          <button id="modal-qty-up" aria-label="Increase quantity">+</button>
        </div>
        <button class="add-to-bag-btn" id="modal-add">Add to bag</button>
      ` : `<p><em>Currently sold out.</em></p>`}
    </div>
  `;

  els.modal.hidden = false;

  document.getElementById("modal-close").addEventListener("click", closeProductModal);
  els.modalScrim.addEventListener("click", closeProductModal, { once: true });

  if (p.in_stock) {
    const qtyVal = document.getElementById("modal-qty-val");
    document.getElementById("modal-qty-down").addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      qtyVal.textContent = qty;
    });
    document.getElementById("modal-qty-up").addEventListener("click", () => {
      qty += 1;
      qtyVal.textContent = qty;
    });
    document.getElementById("modal-add").addEventListener("click", () => {
      addToCart(p.slug, qty);
      closeProductModal();
    });
  }
}

function closeProductModal() {
  els.modal.hidden = true;
  els.modalPanel.innerHTML = "";
}

function renderCart() {
  const cart = loadCart();
  els.cartCount.textContent = cartTotalItems(cart);

  if (!cart.length) {
    els.cartItems.innerHTML = `<p class="cart-empty">Your bag is empty — go treat yourself.</p>`;
    els.cartSubtotal.textContent = money(0);
    els.checkoutBtn.disabled = true;
    return;
  }

  let subtotal = 0;
  els.cartItems.innerHTML = "";

  cart.forEach((line) => {
    const p = PRODUCTS.find((pp) => pp.slug === line.slug);
    if (!p) return;
    subtotal += p.price * line.qty;

    const img = p.images && p.images[0] ? p.images[0] : "";
    const row = document.createElement("div");
    row.className = "cart-line";
    row.innerHTML = `
      ${img ? `<img src="${img}" alt="${p.name}" />` : "<div></div>"}
      <div>
        <div class="cart-line-name">${p.name}</div>
        <div class="cart-line-meta">
          <button data-action="dec">−</button>
          <span>${line.qty}</span>
          <button data-action="inc">+</button>
          <span>· ${money(p.price, p.currency)}</span>
        </div>
      </div>
      <button class="cart-line-remove" data-action="remove">Remove</button>
    `;

    row.querySelector('[data-action="dec"]').addEventListener("click", () => updateQty(line.slug, -1));
    row.querySelector('[data-action="inc"]').addEventListener("click", () => updateQty(line.slug, 1));
    row.querySelector('[data-action="remove"]').addEventListener("click", () => removeLine(line.slug));

    els.cartItems.appendChild(row);
  });

  els.cartSubtotal.textContent = money(subtotal);
  els.checkoutBtn.disabled = false;
}

function openCart() {
  els.cartDrawer.classList.add("open");
  els.cartScrim.hidden = false;
  els.cartToggle.setAttribute("aria-expanded", "true");
}

function closeCart() {
  els.cartDrawer.classList.remove("open");
  els.cartScrim.hidden = true;
  els.cartToggle.setAttribute("aria-expanded", "false");
}

/* ---------- Checkout ---------- */

async function checkout() {
  const cart = loadCart();
  if (!cart.length) return;

  els.checkoutBtn.disabled = true;
  els.checkoutBtn.textContent = "Redirecting…";
  els.checkoutError.hidden = true;

  try {
    const res = await fetch("/.netlify/functions/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart,
        packagingNote: els.packagingNote.value.trim(),
      }),
    });

    if (!res.ok) throw new Error(await res.text());
    const { url } = await res.json();
    if (!url) throw new Error("No checkout URL returned.");
    window.location.href = url;
  } catch (err) {
    console.error(err);
    els.checkoutError.textContent = "Couldn't start checkout. Please try again in a moment.";
    els.checkoutError.hidden = false;
    els.checkoutBtn.disabled = false;
    els.checkoutBtn.textContent = "Checkout with Stripe";
  }
}

/* ---------- Init ---------- */

els.cartToggle.addEventListener("click", () => {
  els.cartDrawer.classList.contains("open") ? closeCart() : openCart();
});
els.cartClose.addEventListener("click", closeCart);
els.cartScrim.addEventListener("click", closeCart);
els.checkoutBtn.addEventListener("click", checkout);

fetch("products.json")
  .then((r) => r.json())
  .then((data) => {
    PRODUCTS = data;
    renderCategoryPills();
    renderCatalog();
    renderCart();
  })
  .catch((err) => {
    console.error(err);
    els.catalog.innerHTML = `<p class="empty-note">Couldn't load products.json — run a build, or check the file exists.</p>`;
  });
