/* Assignment 3 - Plain JavaScript, Fetch API, DOM events and array methods. */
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
    // The product detail page has the same product record in products.json.
    console.error("Product not found in products.json:", productId);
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
    art.href = "product.html";
    const image = document.createElement("img");
    image.className = "shoe";
    image.src = product.image;
    image.alt = `${product.name} in ${product.color}`;
    image.loading = "lazy";
    art.appendChild(image);
    const heading = document.createElement("h3");
    heading.className = "product-name";
    const link = document.createElement("a");
    link.href = "product.html";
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
  form.addEventListener("submit", (event) => {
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
    status.textContent = "Order details validated successfully. This assignment demo does not process real payments.";
    status.className = "validation-status success";
    cart = [];
    saveCart(); updateCartCount();
    form.reset();
  });
}

async function loadProducts() {
  if (!document.getElementById("product-grid") && !document.getElementById("detail-add-to-cart")) return;
  try {
    const response = await fetch("products.json");
    if (!response.ok) throw new Error(`HTTP ${response.status} while loading products.json`);
    products = await response.json();
    if (!Array.isArray(products)) throw new Error("products.json must contain an array");
    renderProducts();
  } catch (error) {
    console.error("Product data could not be loaded:", error);
    const grid = document.getElementById("product-grid");
    if (grid) grid.innerHTML = '<p class="col-12">Products could not be loaded. Run this site with a local web server.</p>';
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  renderCartPage();
  setupDetailButton();
  setupCheckoutValidation();
  loadProducts();
});
