/* Assignment 4: Vanilla JS frontend connected to FastAPI + MongoDB. */
"use strict";

const API_BASE = "http://127.0.0.1:8000/api";
const CART_KEY = "allbirds-assignment4-cart";
const TOKEN_KEY = "allbirds-access-token";
const USER_KEY = "allbirds-user";
const MAX_QUANTITY = 10;
let products = [];
let cart = readCart();

function readCart() {
  try { const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
function money(value) { return `$${Number(value).toFixed(2)}`; }
function token() { return localStorage.getItem(TOKEN_KEY); }
function authHeaders() { return token() ? { Authorization: `Bearer ${token()}` } : {}; }
function setStatus(message, type = "error") {
  const element = document.getElementById("auth-status") || document.getElementById("checkout-status");
  if (element) { element.textContent = message; element.className = `validation-status ${type}`; }
}
async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...authHeaders(), ...(options.headers || {}) };
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/login") localStorage.removeItem(TOKEN_KEY);
    const detail = data && data.detail;
    throw new Error(Array.isArray(detail) ? detail.map(x => x.msg).join(", ") : (detail || `Request failed (${response.status})`));
  }
  return data;
}
function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("#cart-count, .cart-count").forEach(el => { el.textContent = count; el.setAttribute("aria-label", `${count} items in cart`); });
}
function addToCart(productId, quantity = 1) {
  const product = products.find(item => Number(item.id) === Number(productId));
  if (!product) { console.error("Product is not available from the API:", productId); return; }
  const existing = cart.find(item => Number(item.id) === Number(product.id));
  if (existing) existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity);
  else cart.push({ id: Number(product.id), name: product.name, color: product.color, price: product.price, image: product.image, quantity: Math.min(quantity, MAX_QUANTITY) });
  saveCart(); updateCartCount(); renderCartPage();
}
function renderProducts() {
  const grid = document.getElementById("product-grid"); if (!grid) return;
  grid.replaceChildren();
  products.forEach(product => {
    const column = document.createElement("div"); column.className = "col";
    const card = document.createElement("article"); card.className = "product-card";
    const badge = document.createElement("span"); badge.className = product.badge ? "pill-new" : "pill-new spacer"; badge.textContent = product.badge || "NEW"; card.appendChild(badge);
    const art = document.createElement("a"); art.className = "art"; art.href = `product.html?id=${product.id}`;
    const image = document.createElement("img"); image.className = "shoe"; image.src = product.image; image.alt = `${product.name} in ${product.color}`; image.loading = "lazy"; art.appendChild(image);
    const heading = document.createElement("h3"); heading.className = "product-name";
    const link = document.createElement("a"); link.href = `product.html?id=${product.id}`; link.textContent = product.name; heading.appendChild(link);
    const color = document.createElement("p"); color.className = "product-color"; color.textContent = product.color;
    const price = document.createElement("p"); price.className = "price"; price.textContent = money(product.price);
    const button = document.createElement("button"); button.type = "button"; button.className = "btn btn-pill btn-dark-pill w-100"; button.textContent = "Add to Cart";
    button.addEventListener("click", () => { addToCart(product.id); button.textContent = "Added"; window.setTimeout(() => button.textContent = "Add to Cart", 900); });
    card.append(art, heading, color, price, button); column.appendChild(card); grid.appendChild(column);
  });
}
async function loadProductDetail() {
  const button = document.getElementById("detail-add-to-cart"); if (!button) return;
  const id = Number(new URLSearchParams(location.search).get("id") || button.dataset.productId || 6);
  try {
    const product = await apiRequest(`/products/${id}`);
    products = [product]; button.dataset.productId = product.id;
    const title = document.querySelector(".pdp-title"); if (title) title.textContent = product.name;
    const price = document.querySelector(".pdp-title")?.parentElement?.querySelector(".fs-5"); if (price) price.textContent = money(product.price);
    const description = document.querySelector(".pdp-title")?.parentElement?.querySelector(".text-secondary"); if (description) description.textContent = product.description;
    document.querySelectorAll(".gallery img.shoe").forEach(img => { img.src = product.image; img.alt = product.name; });
    const colorLabel = document.querySelector(".pdp-title")?.parentElement?.querySelector("legend span"); if (colorLabel) colorLabel.textContent = product.color;
  } catch (error) { console.error("Could not load product detail:", error); setStatus(error.message); button.disabled = true; }
}
function renderCartPage() {
  const container = document.getElementById("cart-items"); if (!container) return;
  container.replaceChildren();
  const empty = document.getElementById("empty-cart"), checkoutLink = document.getElementById("checkout-link");
  if (!cart.length) { if (empty) empty.hidden = false; if (checkoutLink) checkoutLink.hidden = true; }
  else {
    if (empty) empty.hidden = true; if (checkoutLink) checkoutLink.hidden = false;
    cart.map(item => {
      const row = document.createElement("article"); row.className = "cart-row";
      const image = document.createElement("img"); image.src = item.image; image.alt = item.name; image.className = "cart-product-image";
      const details = document.createElement("div"); details.className = "cart-product-details";
      const name = document.createElement("h2"); name.textContent = item.name;
      const color = document.createElement("p"); color.textContent = item.color || "";
      const price = document.createElement("p"); price.textContent = `${money(item.price)} each`; details.append(name, color, price);
      const controls = document.createElement("div"); controls.className = "cart-controls";
      const label = document.createElement("label"); label.textContent = "Qty "; const qty = document.createElement("input"); qty.type = "number"; qty.min = "1"; qty.max = String(MAX_QUANTITY); qty.value = item.quantity; qty.setAttribute("aria-label", `Quantity for ${item.name}`);
      qty.addEventListener("change", () => { const n = Number.parseInt(qty.value, 10); if (!Number.isInteger(n) || n < 1) cart = cart.filter(x => x.id !== item.id); else item.quantity = Math.min(n, MAX_QUANTITY); saveCart(); updateCartCount(); renderCartPage(); }); label.appendChild(qty);
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "btn btn-pill btn-line"; remove.textContent = "Remove"; remove.addEventListener("click", () => { cart = cart.filter(x => x.id !== item.id); saveCart(); updateCartCount(); renderCartPage(); });
      const subtotal = document.createElement("strong"); subtotal.textContent = money(item.price * item.quantity); controls.append(label, remove, subtotal); row.append(image, details, controls); container.appendChild(row);
    });
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0); const totalEl = document.getElementById("cart-total"); if (totalEl) totalEl.textContent = money(total);
}
function setupDetailButton() {
  const button = document.getElementById("detail-add-to-cart"); if (!button) return;
  button.addEventListener("click", () => { const q = Math.max(1, Math.min(MAX_QUANTITY, Number.parseInt(document.getElementById("qty")?.value || "1", 10) || 1)); addToCart(button.dataset.productId, q); const old = button.textContent; button.textContent = "Added to Cart"; window.setTimeout(() => button.textContent = old, 1000); });
}
function setupAuthForms() {
  const register = document.getElementById("register-form");
  if (register) register.addEventListener("submit", async event => {
    event.preventDefault();
    const full_name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    if (full_name.length < 3 || password.length < 8) return setStatus("Enter your name and a password with at least 8 characters.");
    try { await apiRequest("/auth/register", { method: "POST", body: JSON.stringify({ full_name, email, password }) }); setStatus("Account created. Redirecting you to login...", "success"); window.setTimeout(() => location.href = "login.html", 900); }
    catch (error) { setStatus(error.message); }
  });
  const login = document.getElementById("login-form");
  if (login) login.addEventListener("submit", async event => {
    event.preventDefault();
    const email = document.getElementById("login-email").value.trim(), password = document.getElementById("login-password").value;
    try { const data = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }); localStorage.setItem(TOKEN_KEY, data.access_token); localStorage.setItem(USER_KEY, JSON.stringify(data.user)); setStatus("Login successful. Redirecting...", "success"); const next = new URLSearchParams(location.search).get("next"); window.setTimeout(() => location.href = next === "checkout" ? "checkout.html" : "index.html", 500); }
    catch (error) { setStatus(error.message); }
  });
}
function setupCheckout() {
  const form = document.getElementById("checkout-form"); if (!form) return;
  const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  const phonePattern = /^03\d{2}-?\d{7}$/;
  const fields = [
    { id: "fullname", test: v => v.trim().length >= 3, message: "Enter your full name (at least 3 characters)." },
    { id: "email-co", test: v => emailPattern.test(v.trim()), message: "Enter a valid email address." },
    { id: "phone", test: v => phonePattern.test(v.trim()), message: "Use a Pakistani mobile number, e.g. 0300-1234567." },
    { id: "address", test: v => v.trim().length >= 5, message: "Enter a complete delivery address." }
  ];
  const validate = field => { const input = document.getElementById(field.id), error = document.getElementById(`${field.id}-error`), valid = field.test(input.value); input.setAttribute("aria-invalid", String(!valid)); if (error) error.textContent = valid ? "" : field.message; return valid; };
  fields.forEach(field => document.getElementById(field.id)?.addEventListener("input", () => validate(field)));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!token()) { location.href = "login.html?next=checkout"; return; }
    if (!fields.map(validate).every(Boolean)) { setStatus("Correct the highlighted fields before placing your order."); return; }
    if (!cart.length) { setStatus("Your cart is empty. Add a product first."); return; }
    const payload = { full_name: document.getElementById("fullname").value.trim(), email: document.getElementById("email-co").value.trim(), phone: document.getElementById("phone").value.trim(), address: document.getElementById("address").value.trim(), items: cart.map(item => ({ product_id: Number(item.id), quantity: item.quantity })) };
    const button = form.querySelector("button[type=submit]"); button.disabled = true; button.textContent = "Placing order...";
    try { const order = await apiRequest("/orders", { method: "POST", body: JSON.stringify(payload) }); cart = []; saveCart(); updateCartCount(); renderCartPage(); form.reset(); setStatus(`Order #${order.id} placed successfully. Total: ${money(order.total)}.`, "success"); }
    catch (error) { setStatus(error.message); if (/login|required|token/i.test(error.message)) location.href = "login.html?next=checkout"; }
    finally { button.disabled = false; button.textContent = "Place order"; }
  });
}
async function loadProducts() {
  const grid = document.getElementById("product-grid");
  if (grid) { try { products = await apiRequest("/products"); renderProducts(); } catch (error) { console.error("Could not load products from API:", error); grid.innerHTML = `<p class="col-12">Products could not be loaded. Start the FastAPI server and seed the database. (${error.message})</p>`; } }
}
document.addEventListener("DOMContentLoaded", () => {
  updateCartCount(); renderCartPage(); setupDetailButton(); setupAuthForms(); setupCheckout();
  if (document.getElementById("product-grid")) loadProducts();
  if (document.getElementById("detail-add-to-cart")) loadProductDetail();
});
