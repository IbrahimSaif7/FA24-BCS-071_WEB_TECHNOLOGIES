/* Assignment 4 - the frontend now talks to the Express REST API. */
"use strict";

const CART_KEY = "allbirds-assignment3-cart";
const MAX_QUANTITY = 10;
let products = [];

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read the saved cart:", error);
    return [];
  }
}

let cart = readCart();

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

function updateCartCount() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll("#cart-count, .cart-count").forEach((badge) => {
    badge.textContent = count;
    badge.setAttribute("aria-label", `${count} items in cart`);
  });
}

function addToCart(productId, quantity = 1) {
  const product = products.find((item) => item.id === String(productId));
  if (!product) {
    console.error("Product not found:", productId);
    return;
  }
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity);
  } else {
    cart.push({ id: product.id, name: product.name, color: product.color,
      price: product.price, image: product.image, quantity: Math.min(quantity, MAX_QUANTITY) });
  }
  saveCart();
  updateCartCount();
  renderCartPage();
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  grid.replaceChildren();
  products.forEach((product) => {
    const column = document.createElement("div");
    column.className = "col";
    const card = document.createElement("article");
    card.className = "product-card";
    if (product.badge) {
      const badge = document.createElement("span");
      badge.className = "pill-new";
      badge.textContent = product.badge;
      card.appendChild(badge);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "pill-new spacer";
      spacer.setAttribute("aria-hidden", "true");
      spacer.textContent = "NEW";
      card.appendChild(spacer);
    }
    const art = document.createElement("a");
    art.className = "art";
    art.href = `product.html?id=${product.id}`;
    const image = document.createElement("img");
    image.className = "shoe";
    image.src = product.image;
    image.alt = `${product.name} in ${product.color}`;
    image.loading = "lazy";
    art.appendChild(image);
    const heading = document.createElement("h3");
    heading.className = "product-name";
    const link = document.createElement("a");
    link.href = `product.html?id=${product.id}`;
    link.textContent = product.name;
    heading.appendChild(link);
    const color = document.createElement("p");
    color.className = "product-color";
    color.textContent = product.color;
    const price = document.createElement("p");
    price.className = "price";
    price.textContent = money(product.price);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-pill btn-dark-pill w-100";
    button.textContent = "Add to Cart";
    button.dataset.productId = product.id;
    button.addEventListener("click", () => addToCart(product.id));
    card.append(art, heading, color, price, button);
    column.appendChild(card);
    grid.appendChild(column);
  });
}

function renderCartPage() {
  const container = document.getElementById("cart-items");
  if (!container) return;
  container.replaceChildren();
  const empty = document.getElementById("empty-cart");
  const checkoutLink = document.getElementById("checkout-link");
  if (cart.length === 0) {
    if (empty) empty.hidden = false;
    if (checkoutLink) checkoutLink.hidden = true;
  } else {
    if (empty) empty.hidden = true;
    if (checkoutLink) checkoutLink.hidden = false;
    cart.map((item) => {
      const row = document.createElement("article");
      row.className = "cart-row";
      const image = document.createElement("img");
      image.src = item.image;
      image.alt = item.name;
      image.className = "cart-product-image";
      const details = document.createElement("div");
      details.className = "cart-product-details";
      const name = document.createElement("h2");
      name.textContent = item.name;
      const color = document.createElement("p");
      color.textContent = item.color || "";
      const price = document.createElement("p");
      price.textContent = `${money(item.price)} each`;
      details.append(name, color, price);
      const controls = document.createElement("div");
      controls.className = "cart-controls";
      const quantityLabel = document.createElement("label");
      quantityLabel.textContent = "Qty ";
      const quantity = document.createElement("input");
      quantity.type = "number";
      quantity.min = "1";
      quantity.max = String(MAX_QUANTITY);
      quantity.value = String(item.quantity);
      quantity.setAttribute("aria-label", `Quantity for ${item.name}`);
      quantity.addEventListener("change", () => {
        const next = Number.parseInt(quantity.value, 10);
        if (!Number.isInteger(next) || next < 1) {
          removeFromCart(item.id);
        } else {
          item.quantity = Math.min(next, MAX_QUANTITY);
          saveCart(); updateCartCount(); renderCartPage();
        }
      });
      quantityLabel.appendChild(quantity);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-pill btn-line";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => removeFromCart(item.id));
      const subtotal = document.createElement("strong");
      subtotal.textContent = money(item.price * item.quantity);
      controls.append(quantityLabel, remove, subtotal);
      row.append(image, details, controls);
      container.appendChild(row);
    });
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalElement = document.getElementById("cart-total");
  if (totalElement) totalElement.textContent = money(total);
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== String(productId));
  saveCart(); updateCartCount(); renderCartPage();
}

function setupDetailButton() {
  const button = document.getElementById("detail-add-to-cart");
  if (!button) return;
  button.addEventListener("click", () => {
    const quantityInput = document.getElementById("qty");
    const quantity = Math.max(1, Math.min(MAX_QUANTITY, Number.parseInt(quantityInput?.value || "1", 10) || 1));
    addToCart(button.dataset.productId, quantity);
    const original = button.textContent;
    button.textContent = "Added to Cart";
    window.setTimeout(() => { button.textContent = original; }, 1200);
  });
}

function setupCheckoutValidation() {
  const form = document.getElementById("checkout-form");
  if (!form) return;
  const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  const phonePattern = /^03\d{2}-?\d{7}$/;
  const fields = [
    { id: "fullname", test: (value) => value.trim().length >= 3, message: "Please enter your full name (at least 3 characters)." },
    { id: "email-co", test: (value) => emailPattern.test(value.trim()), message: "Enter a valid email, for example name@example.com." },
    { id: "phone", test: (value) => phonePattern.test(value.trim()), message: "Enter a valid Pakistani mobile number, e.g. 0300-1234567 or 03001234567." },
    { id: "address", test: (value) => value.trim().length >= 5, message: "Please enter an address of at least 5 characters." }
  ];
  fields.forEach(({ id }) => {
    const input = document.getElementById(id);
    input?.addEventListener("input", () => validateField(id));
  });
  function validateField(id) {
    const field = fields.find((item) => item.id === id);
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    if (!field || !input) return true;
    const valid = field.test(input.value);
    input.setAttribute("aria-invalid", String(!valid));
    if (error) error.textContent = valid ? "" : field.message;
    return valid;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const valid = fields.map((field) => validateField(field.id)).every(Boolean);
    const status = document.getElementById("checkout-status");
    if (!valid) {
      status.textContent = "Please correct the highlighted fields before placing your order.";
      status.className = "validation-status error";
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    if (cart.length === 0) {
      status.textContent = "Your cart is empty. Add a product before placing an order.";
      status.className = "validation-status error";
      return;
    }
    if (!getToken()) {
      window.location.href = "login.html?next=checkout.html";
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.disabled = true; // stops a double click creating two orders
    try {
      const order = await api("/api/orders", {
        items: cart.map(({ id, quantity }) => ({ id, quantity })),
        shipping: Object.fromEntries(new FormData(form))
      });
      status.textContent = `Order placed! Order ID: ${order.orderId}. Total: ${money(order.total)}`;
      status.className = "validation-status success";
      cart = [];
      saveCart(); updateCartCount();
      form.reset();
    } catch (error) {
      if (error.status === 401) {
        logout("login.html?next=checkout.html");
        return;
      }
      status.textContent = error.message;
      status.className = "validation-status error";
    } finally {
      button.disabled = false;
    }
  });
}

/* ---------- API helper and login state ---------- */
const TOKEN_KEY = "allbirds-token";
const USER_KEY = "allbirds-user";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// GET when there is no body, otherwise POST with JSON. The token is sent when logged in.
async function api(url, body) {
  const headers = {};
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || `HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function logout(goTo = "index.html") {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.href = goTo;
}

function setupAuthLink() {
  const icons = document.querySelector(".header-icons");
  if (!icons) return;
  const link = document.createElement("a");
  link.className = "icon-link";
  link.href = "login.html";
  link.textContent = "Log in";
  if (getToken()) {
    link.textContent = `Log out (${localStorage.getItem(USER_KEY) || "me"})`;
    link.addEventListener("click", (event) => { event.preventDefault(); logout(); });
  }
  icons.prepend(link);
}

function setupAuthForm() {
  const form = document.getElementById("auth-form");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.getElementById("auth-status");
    try {
      const data = await api(`/api/auth/${form.dataset.mode}`, Object.fromEntries(new FormData(form)));
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, data.user.name);
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next === "checkout.html" ? next : "index.html";
    } catch (error) {
      status.textContent = error.message;
      status.className = "validation-status error";
    }
  });
}

// product.html?id=3 shows product 3, loaded from GET /api/products/:id
async function loadProductDetail() {
  const button = document.getElementById("detail-add-to-cart");
  if (!button) return;
  const id = new URLSearchParams(window.location.search).get("id") || "6";
  button.disabled = true;
  try {
    const product = await api(`/api/products/${encodeURIComponent(id)}`);
    products = [product];
    button.dataset.productId = product.id;
    button.disabled = false;
    document.title = `${product.name} | Allbirds clone`;
    document.querySelector(".pdp-title").textContent = product.name;
    document.querySelector(".breadcrumb-item.active").textContent = product.name;
    document.querySelector(".pdp-title + p").textContent = money(product.price);
    document.querySelector(".pdp-title + p + p").textContent = product.description;
    document.querySelector(".pdp-details p").textContent = product.description;
    document.querySelector("legend span").textContent = product.color;
    document.querySelectorAll(".swatch, .swatch + label").forEach((el) => { el.hidden = true; });
    document.querySelectorAll(".gallery img").forEach((img) => { img.src = product.image; img.alt = product.name; });
  } catch (error) {
    document.querySelector(".pdp-title").textContent = error.message;
  }
}

async function loadProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  try {
    products = await api("/api/products");
    renderProducts();
  } catch (error) {
    console.error("Product data could not be loaded:", error);
    grid.innerHTML = '<p class="col-12">Products could not be loaded. Is the server running?</p>';
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  renderCartPage();
  setupDetailButton();
  setupCheckoutValidation();
  setupAuthLink();
  setupAuthForm();
  loadProductDetail();
  loadProducts();
});
