/* Assignment 4: Vanilla JS frontend connected to FastAPI + MongoDB. */
"use strict"; // sticter rules for JavaScript, e.g. prevents using undeclared variables

const API_BASE = "http://127.0.0.1:8000/api"; // base URL for the FastAPI backend
const CART_KEY = "allbirds-assignment4-cart"; // key used to store the cart in localStorage
const TOKEN_KEY = "allbirds-access-token"; // key used to store the access token in localStorage
const USER_KEY = "allbirds-user"; // key used to store the user info in localStorage
const MAX_QUANTITY = 10; // maximum quantity of a product that can be added to the cart
let products = [];
let cart = readCart(); // readCart() reads the cart from localStorage and returns it as an array of items. If the cart is empty or invalid, it returns an empty array.

function readCart() {
  try {
    const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); //retrieve saved cart from localStorage and parse it as JSON. If the cart is not found, return an empty array.
    return Array.isArray(value) ? value : []; //check if the parsed value is an array. If it is, return it; otherwise, return an empty array.
  } catch {
    return []; //if there is an error parsing the cart, return an empty array
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart)); // save the cart to localStorage as a JSON string
}

function money(value) {
  return `$${Number(value).toFixed(2)}`; //format a number as a currency string with two decimal places and a dollar sign
}

function token() {
  return localStorage.getItem(TOKEN_KEY); //retrieve the access token from localStorage
}

function authHeaders() {
  return token()
    ? {
        Authorization: `Bearer ${token()}`, //if token exists, return authorization header
      }
    : {}; //return empty object if token does not exist
}

function setStatus(message, type = "error") {
  //sets the status message for auth-status and checkout-status elements
  const element =
    document.getElementById("auth-status") ||
    document.getElementById("checkout-status");
  if (element) {
    element.textContent = message;
    element.className = `validation-status ${type}`;
  }
}

async function apiRequest(path, options = {}) {
  //communicates with the FastAPI backend using fetch API.
  const headers = {
    "Content-Type": "application/json", //tells the server that the request body is in JSON format
    ...authHeaders(), //adds the authorization header if the user is logged in
    ...(options.headers || {}), // allows the caller to add additional headers to the request
  };
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers }); //the fetch function sends HTTP request to the specified URL. It returns a promise that resolves to the response object.
  const data =
    response.status === 204 ? null : await response.json().catch(() => ({})); //the response is expected to be in JSON format. If the response status is 204 (No Content), return null. Otherwise, parse the response body as JSON. If parsing fails, return an empty object.
  if (!response.ok) {
    //the ok property of the response object indicates whether the request was successful (status code in the range 200-299). If the request failed, throw an error with a message that includes the status code and any error details returned by the server.
    if (response.status === 401 && path !== "/auth/login")
      //the 401 status code indicates that the user is not authorized to access the requested resource. If the request failed due to an unauthorized error, remove the access token from localStorage to force the user to log in again.
      localStorage.removeItem(TOKEN_KEY);
    const detail = data && data.detail; //the detail property of the response body may contain additional information about the error. If it is an array, join the messages into a single string. Otherwise, use the detail message or a default message that includes the status code.
    throw new Error(
      Array.isArray(detail)
        ? detail.map((x) => x.msg).join(", ")
        : detail || `Request failed (${response.status})`,
    );
  }
  return data;
}

function updateCartCount() {
  //updates the cart count displayed in the header and other elements with the class "cart-count".
  const count = cart.reduce((sum, item) => sum + item.quantity, 0); //the reduce method iterates over the cart array and sums the quantity of each item to get the total count of items in the cart.
  document.querySelectorAll("#cart-count, .cart-count").forEach((el) => {
    //the querySelectorAll method selects all elements with the ID "cart-count" or the class "cart-count". The forEach method iterates over each selected element and updates its text content and aria-label attribute to reflect the current cart count.
    el.textContent = count;
    el.setAttribute("aria-label", `${count} items in cart`);
  });
}

function addToCart(productId, quantity = 1) {
  const product = products.find(
    //the find method searches the products array for a product with the specified productId. It returns the first matching product or undefined if no match is found.
    (item) => Number(item.id) === Number(productId), //the comparison uses Number() to ensure that both values are treated as numbers, in case they are stored as strings in the products array or passed as strings to the function.
  );
  if (!product) {
    console.error("Product is not available from the API:", productId);
    return;
  }
  const existing = cart.find((item) => Number(item.id) === Number(product.id)); //the find method searches the cart array for an existing item with the same product ID. If found, it returns the existing item; otherwise, it returns undefined.
  if (existing)
    existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity); //the quantity of the existing item is updated by adding the new quantity to the existing quantity, but it is capped at MAX_QUANTITY to prevent exceeding the maximum allowed quantity.
  else
    cart.push({
      //the new product is added to the cart as an object with its ID, name, color, price, image, and quantity. The quantity is also capped at MAX_QUANTITY.
      id: Number(product.id),
      name: product.name,
      color: product.color,
      price: product.price,
      image: product.image,
      quantity: Math.min(quantity, MAX_QUANTITY),
    });
  saveCart(); //the updated cart is saved to localStorage using the saveCart function, which serializes the cart array as a JSON string and stores it under the CART_KEY.
  updateCartCount(); //the cart count displayed in the header and other elements is updated to reflect the new total quantity of items in the cart by calling the updateCartCount function.
  renderCartPage(); //the cart page is re-rendered to reflect the changes in the cart by calling the renderCartPage function, which updates the DOM elements that display the cart items and their quantities.
}

function renderProducts() {
  //this function dynamically generates and displays product cards on the webpage based on the products array.
  const grid = document.getElementById("product-grid"); //the product-grid element is selected from the DOM using its ID. This element serves as the container for the product cards.
  if (!grid) return;
  grid.replaceChildren(); //the replaceChildren method is called on the grid element to remove any existing child elements, ensuring that the grid is empty before rendering new product cards.
  products.forEach((product) => {
    const column = document.createElement("div"); //the createElement method is used to create a new div element that will serve as a column for the product card. The column is assigned the class "col" to apply Bootstrap's grid layout styling.
    column.className = "col";
    const card = document.createElement("article"); //the createElement method is used to create a new article element that will serve as the product card. The card is assigned the class "product-card" to apply custom styling for product cards.
    card.className = "product-card";
    const badge = document.createElement("span"); //the createElement method is used to create a new span element that will serve as a badge for the product card. The badge is assigned a class based on whether the product has a badge property. If it does, the class "pill-new" is applied; otherwise, the class "pill-new spacer" is applied. The text content of the badge is set to the product's badge value or "NEW" if no badge is provided.
    badge.className = product.badge ? "pill-new" : "pill-new spacer";
    badge.textContent = product.badge || "NEW";
    card.appendChild(badge);
    const art = document.createElement("a"); //the createElement method is used to create a new anchor element that will serve as a clickable link for the product card. The anchor is assigned the class "art" and its href attribute is set to the product detail page URL, which includes the product's ID as a query parameter.
    art.className = "art";
    art.href = `product.html?id=${product.id}`; //the href attribute is set to the product detail page URL, which includes the product's ID as a query parameter. This allows users to click on the product card and navigate to the corresponding product detail page.
    const image = document.createElement("img"); //the createElement method is used to create a new img element that will display the product's image. The image is assigned the class "shoe" and its src attribute is set to the product's image URL. The alt attribute is set to a descriptive text that includes the product's name and color, providing accessibility for screen readers. The loading attribute is set to "lazy" to defer loading of the image until it is needed, improving page load performance.
    image.className = "shoe";
    image.src = product.image;
    image.alt = `${product.name} in ${product.color}`;
    image.loading = "lazy"; //the loading attribute is set to "lazy" to defer loading of the image until it is needed, improving page load performance.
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
    button.addEventListener("click", () => {
      addToCart(product.id);
      button.textContent = "Added";
      window.setTimeout(() => (button.textContent = "Add to Cart"), 900); //the setTimeout function is used to change the button text back to "Add to Cart" after 900 milliseconds, providing visual feedback to the user that the product has been added to the cart.
    });
    card.append(art, heading, color, price, button);
    column.appendChild(card);
    grid.appendChild(column);
  });
}

async function loadProductDetail() {
  //this function loads the details of a specific product based on the product ID obtained from the URL query parameters or the data-product-id attribute of the "Add to Cart" button. It fetches the product data from the API and updates the relevant elements on the product detail page.
  const button = document.getElementById("detail-add-to-cart"); //the "Add to Cart" button is selected from the DOM using its ID. This button is used to add the product to the cart and also serves as a reference for obtaining the product ID if it is not present in the URL query parameters.
  if (!button) return;
  const id = Number(
    new URLSearchParams(location.search).get("id") || //the URLSearchParams API is used to parse the query parameters from the current page's URL. The get method retrieves the value of the "id" parameter, which represents the product ID. If the "id" parameter is not present in the URL, it falls back to using the data-product-id attribute of the "Add to Cart" button. If neither is available, it defaults to 6 as a fallback product ID.
      button.dataset.productId || //the dataset property is used to access the data attributes of the button element. The data-product-id attribute is expected to contain the product ID for the product being displayed on the detail page.
      6, //the fallback product ID of 6 is used if neither the URL query parameter nor the button's data attribute provides a valid product ID. This ensures that there is always a valid product ID to fetch from the API, preventing errors when loading the product detail page.
  );
  try {
    const product = await apiRequest(`/products/${id}`); //the apiRequest function is called with the endpoint for fetching the product details based on the obtained product ID. It sends an HTTP GET request to the API and awaits the response, which is expected to contain the product data in JSON format.
    products = [product];
    button.dataset.productId = product.id; //the data-product-id attribute of the "Add to Cart" button is updated with the fetched product's ID. This ensures that the button has the correct product ID for adding the product to the cart when clicked.
    const title = document.querySelector(".pdp-title"); //the product title element is selected from the DOM using its class name. This element is expected to display the name of the product on the detail page.
    if (title) title.textContent = product.name; //the text content of the product title element is updated with the fetched product's name, providing the user with the correct product name on the detail page.
    const price = document
      .querySelector(".pdp-title") //the product title element is selected again to find its parent element, which is expected to contain the price element. The querySelector method is used to locate the price element with the class "fs-5" within the parent element. This allows the function to update the price displayed on the detail page with the correct value from the fetched product data.
      ?.parentElement?.querySelector(".fs-5");
    if (price) price.textContent = money(product.price);
    const description = document
      .querySelector(".pdp-title")
      ?.parentElement?.querySelector(".text-secondary");
    if (description) description.textContent = product.description;
    document.querySelectorAll(".gallery img.shoe").forEac3h((img) => {
      img.src = product.image;
      img.alt = product.name;
    });
    const colorLabel = document
      .querySelector(".pdp-title")
      ?.parentElement?.querySelector("legend span");
    if (colorLabel) colorLabel.textContent = product.color;
  } catch (error) {
    console.error("Could not load product detail:", error);
    setStatus(error.message);
    button.disabled = true;
  }
}

function renderCartPage() {
  //this function dynamically generates and displays the contents of the shopping cart on the cart page. It updates the DOM elements to reflect the current state of the cart, including the list of items, their quantities, and the total price.
  const container = document.getElementById("cart-items");
  if (!container) return;
  container.replaceChildren(); //the replaceChildren method is called on the container element to remove any existing child elements, ensuring that the cart items are cleared before rendering the updated cart contents.
  const empty = document.getElementById("empty-cart"), //the empty-cart element is selected from the DOM using its ID. This element is expected to display a message indicating that the cart is empty. It will be shown or hidden based on whether the cart has any items.
    checkoutLink = document.getElementById("checkout-link"); //the checkout-link element is selected from the DOM using its ID. This element is expected to be a link or button that allows the user to proceed to the checkout page. It will be shown or hidden based on whether the cart has any items.
  if (!cart.length) {
    if (empty) empty.hidden = false; //the hidden property of the empty-cart element is set to false, making it visible to indicate that the cart is empty.
    if (checkoutLink) checkoutLink.hidden = true; //the hidden property of the checkout-link element is set to true, hiding it since there are no items in the cart to proceed to checkout.
  } else {
    if (empty) empty.hidden = true; //the hidden property of the empty-cart element is set to true, hiding it since there are items in the cart.
    if (checkoutLink) checkoutLink.hidden = false; //the hidden property of the checkout-link element is set to false, making it visible since there are items in the cart that can be checked out.
    cart.map((item) => {
      const row = document.createElement("article"); //the createElement method is used to create a new article element that will serve as a row for each item in the cart. The row is assigned the class "cart-row" to apply custom styling for cart items.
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
      const label = document.createElement("label");
      label.textContent = "Qty ";
      const qty = document.createElement("input");
      qty.type = "number";
      qty.min = "1";
      qty.max = String(MAX_QUANTITY);
      qty.value = item.quantity;
      qty.setAttribute("aria-label", `Quantity for ${item.name}`);
      qty.addEventListener("change", () => {
        //this event listener is triggered when the user changes the quantity of an item in the cart. It updates the quantity of the item in the cart, saves the updated cart to localStorage, and re-renders the cart page to reflect the changes.
        const n = Number.parseInt(qty.value, 10);
        if (!Number.isInteger(n) || n < 1)
          cart = cart.filter((x) => x.id !== item.id);
        else item.quantity = Math.min(n, MAX_QUANTITY);
        saveCart();
        updateCartCount();
        renderCartPage();
      });
      label.appendChild(qty); //the quantity input element is appended to the label element, allowing users to change the quantity of the item in the cart. The label provides context for the input field, indicating that it represents the quantity of the specific product.
      const remove = document.createElement("button"); //the createElement method is used to create a new button element that will serve as a "Remove" button for the item in the cart. The button is assigned the class "btn btn-pill btn-line" to apply custom styling for buttons. The text content of the button is set to "Remove", indicating its purpose to the user.
      remove.type = "button";
      remove.className = "btn btn-pill btn-line";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        //this event listener is triggered when the user clicks the "Remove" button for an item in the cart. It removes the item from the cart, saves the updated cart to localStorage, and re-renders the cart page to reflect the changes.
        cart = cart.filter((x) => x.id !== item.id);
        saveCart();
        updateCartCount();
        renderCartPage();
      });
      const subtotal = document.createElement("strong");
      subtotal.textContent = money(item.price * item.quantity);
      controls.append(label, remove, subtotal);
      row.append(image, details, controls);
      container.appendChild(row);
    });
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalEl = document.getElementById("cart-total");
  if (totalEl) totalEl.textContent = money(total);
}

function setupDetailButton() {
  //this function sets up the event listener for the "Add to Cart" button on the product detail page. It retrieves the button element from the DOM and adds a click event listener that adds the product to the cart with the specified quantity when clicked. It also provides visual feedback to the user by temporarily changing the button text to indicate that the product has been added to the cart.
  const button = document.getElementById("detail-add-to-cart");
  if (!button) return;
  button.addEventListener("click", () => {
    //this event listener is triggered when the user clicks the "Add to Cart" button on the product detail page. It retrieves the quantity specified by the user from the input field with the ID "qty", ensuring that it is within the allowed range (1 to MAX_QUANTITY). It then calls the addToCart function to add the product to the cart with the specified quantity. After adding the product, it temporarily changes the button text to "Added to Cart" for 1 second to provide visual feedback to the user, and then reverts it back to its original text.
    const q = Math.max(
      1, //the Math.max function is used to ensure that the quantity is at least 1. It takes the maximum value between 1 and the parsed quantity from the input field, preventing users from adding zero or negative quantities to the cart.
      Math.min(
        MAX_QUANTITY,
        Number.parseInt(document.getElementById("qty")?.value || "1", 10) || 1, //the Math.min function is used to ensure that the quantity does not exceed the maximum allowed quantity (MAX_QUANTITY). It takes the minimum value between MAX_QUANTITY and the parsed quantity from the input field. If the input field is empty or contains an invalid value, it defaults to 1. This ensures that the quantity added to the cart is always within the valid range of 1 to MAX_QUANTITY.
      ),
    );
    addToCart(button.dataset.productId, q); //the addToCart function is called with the product ID (retrieved from the button's data-product-id attribute) and the validated quantity (q). This adds the specified product to the cart with the desired quantity.
    const old = button.textContent; //the current text content of the button is stored in the variable old. This allows the function to revert the button text back to its original state after providing visual feedback to the user.
    button.textContent = "Added to Cart";
    window.setTimeout(() => (button.textContent = old), 1000); //the setTimeout function is used to change the button text back to its original value (stored in old) after 1000 milliseconds (1 second). This provides visual feedback to the user that the product has been successfully added to the cart, and then reverts the button text back to its original state for further interactions.
  });
}

function setupAuthForms() {
  //this function sets up the event listeners for the registration and login forms on the authentication pages. It retrieves the form elements from the DOM and adds submit event listeners that handle the form submissions. When the user submits the registration form, it validates the input fields, sends a POST request to the API to create a new account, and provides feedback to the user. Similarly, when the user submits the login form, it sends a POST request to authenticate the user, stores the access token and user information in localStorage, and redirects the user to the appropriate page based on their login status.
  const register = document.getElementById("register-form");
  if (register)
    register.addEventListener("submit", async (event) => {
      //this event listener is triggered when the user submits the registration form. It prevents the default form submission behavior, retrieves the input values for full name, email, and password, and performs basic validation on the inputs. If the inputs are valid, it sends a POST request to the API to create a new account. If the registration is successful, it provides feedback to the user and redirects them to the login page after a short delay. If there is an error during registration, it displays an error message to the user.
      event.preventDefault(); //the preventDefault method is called on the event object to prevent the default form submission behavior, which would cause the page to reload. This allows the function to handle the form submission asynchronously without refreshing the page.
      const full_name = document.getElementById("register-name").value.trim();
      const email = document.getElementById("register-email").value.trim();
      const password = document.getElementById("register-password").value;
      if (full_name.length < 3 || password.length < 8)
        return setStatus(
          "Enter your name and a password with at least 8 characters.",
        );
      try {
        await apiRequest("/auth/register", {
          //the apiRequest function is called with the endpoint for user registration and the request options. It sends an HTTP POST request to the API with the user's full name, email, and password in the request body. The request body is serialized as a JSON string using JSON.stringify. The function awaits the response from the API, which indicates whether the registration was successful or if there were any errors.
          method: "POST", //the method property is set to "POST" to indicate that the request is a POST request, which is used for creating new resources on the server. In this case, it is used to create a new user account.
          body: JSON.stringify({ full_name, email, password }), //the body property is set to a JSON string that contains the user's full name, email, and password. The JSON.stringify method is used to convert the JavaScript object into a JSON string format that can be sent in the request body.
        });
        setStatus("Account created. Redirecting you to login...", "success"); //the setStatus function is called to display a success message to the user, indicating that the account has been created successfully and that they will be redirected to the login page. The second argument "success" specifies the type of message to be displayed, which can be used for styling purposes.
        window.setTimeout(() => (location.href = "login.html"), 900); //the setTimeout function is used to delay the redirection to the login page by 900 milliseconds (0.9 seconds). This allows the user to see the success message before being redirected to the login page.
      } catch (error) {
        setStatus(error.message);
      }
    });
  const login = document.getElementById("login-form");
  if (login)
    login.addEventListener("submit", async (event) => {
      //this event listener is triggered when the user submits the login form. It prevents the default form submission behavior, retrieves the input values for email and password, and sends a POST request to the API to authenticate the user. If the login is successful, it stores the access token and user information in localStorage, provides feedback to the user, and redirects them to the appropriate page based on their login status. If there is an error during login, it displays an error message to the user.
      event.preventDefault();
      const email = document.getElementById("login-email").value.trim(),
        password = document.getElementById("login-password").value;
      try {
        const data = await apiRequest("/auth/login", {
          //the apiRequest function is called with the endpoint for user login and the request options. It sends an HTTP POST request to the API with the user's email and password in the request body. The request body is serialized as a JSON string using JSON.stringify. The function awaits the response from the API, which contains the access token and user information if the login is successful.
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        localStorage.setItem(TOKEN_KEY, data.access_token); //the access token returned by the API is stored in localStorage under the TOKEN_KEY. This allows the application to persist the user's authentication state across page reloads and sessions, enabling the user to remain logged in until the token expires or is removed.
        localStorage.setItem(USER_KEY, JSON.stringify(data.user)); //the user information returned by the API is stored in localStorage under the USER_KEY. The user object is serialized as a JSON string using JSON.stringify before being stored. This allows the application to access the user's information, such as their name and email, for display or personalization purposes throughout the application.
        setStatus("Login successful. Redirecting...", "success"); //the setStatus function is called to display a success message to the user, indicating that the login was successful and that they will be redirected to the appropriate page. The second argument "success" specifies the type of message to be displayed, which can be used for styling purposes.
        const next = new URLSearchParams(location.search).get("next"); //the URLSearchParams API is used to parse the query parameters from the current page's URL. The get method retrieves the value of the "next" parameter, which indicates the page to redirect the user to after a successful login. If the "next" parameter is not present in the URL, it defaults to null.
        window.setTimeout(
          () =>
            (location.href =
              next === "checkout" ? "checkout.html" : "index.html"), //the setTimeout function is used to delay the redirection to the appropriate page by 500 milliseconds (0.5 seconds). This allows the user to see the success message before being redirected. The location.href property is set to either "checkout.html" if the "next" parameter is equal to "checkout", or "index.html" otherwise, determining the page to redirect the user to after login.
          500,
        );
      } catch (error) {
        setStatus(error.message);
      }
    });
}

function setupCheckout() {
  //this function sets up the event listener for the checkout form on the checkout page. It retrieves the form element from the DOM and adds a submit event listener that handles the form submission. When the user submits the checkout form, it validates the input fields, checks if the user is logged in, and sends a POST request to the API to place the order. If the order is placed successfully, it clears the cart, updates the cart count, and provides feedback to the user. If there is an error during checkout, it displays an error message to the user and redirects them to the login page if necessary.
  const form = document.getElementById("checkout-form");
  if (!form) return;
  const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/; //this regular expression pattern is used to validate email addresses. It checks for a valid format that includes alphanumeric characters, special characters, an "@" symbol, a domain name, and a top-level domain (TLD) with at least two characters.
  const phonePattern = /^03\d{2}-?\d{7}$/; //this regular expression pattern is used to validate phone numbers. It checks for a valid format that includes a leading "03" followed by two digits and then seven digits, with an optional hyphen in between.
  const fields = [
    //this array defines the fields to be validated in the checkout form. Each field object contains an ID, a test function that validates the input value, and an error message to be displayed if the validation fails. The fields include full name, email, phone number, and delivery address.
    {
      id: "fullname",
      test: (v) => v.trim().length >= 3,
      message: "Enter your full name (at least 3 characters).",
    },
    {
      id: "email-co",
      test: (v) => emailPattern.test(v.trim()),
      message: "Enter a valid email address.",
    },
    {
      id: "phone",
      test: (v) => phonePattern.test(v.trim()),
      message: "Use a Pakistani mobile number, e.g. 0300-1234567.",
    },
    {
      id: "address",
      test: (v) => v.trim().length >= 5,
      message: "Enter a complete delivery address.",
    },
  ];
  const validate = (field) => {
    //this function validates a specific field in the checkout form. It retrieves the input element and the corresponding error message element based on the field's ID. It then tests the input value against the field's validation function and updates the input's aria-invalid attribute accordingly. If the validation fails, it displays the error message; otherwise, it clears any existing error message. The function returns a boolean indicating whether the field is valid or not.
    const input = document.getElementById(field.id),
      error = document.getElementById(`${field.id}-error`), //the error message element is expected to have an ID that follows the pattern of the field's ID with "-error" appended to it. This allows the function to locate the corresponding error message element for each input field.
      valid = field.test(input.value); //the test function defined in the field object is called with the input value to determine if the field is valid. It returns true if the validation passes and false if it fails.
    input.setAttribute("aria-invalid", String(!valid)); //the aria-invalid attribute is set on the input element to indicate whether the field is valid or not. If the field is valid, the attribute is set to "false"; if it is invalid, it is set to "true". This provides accessibility information to assistive technologies, allowing users with disabilities to understand the validation state of the input fields.
    if (error) error.textContent = valid ? "" : field.message; //the text content of the error message element is updated based on the validation result. If the field is valid, the error message is cleared (set to an empty string). If the field is invalid, the corresponding error message defined in the field object is displayed to inform the user about the validation issue.
    return valid;
  };
  fields.forEach(
    (
      field, //the forEach method is used to iterate over each field in the fields array. For each field, an input event listener is added to the corresponding input element. This allows the validation function to be called whenever the user types or modifies the input value, providing real-time feedback on the validity of the field.
    ) =>
      document
        .getElementById(field.id)
        ?.addEventListener("input", () => validate(field)),
  );
  form.addEventListener("submit", async (event) => {
    //this event listener is triggered when the user submits the checkout form. It prevents the default form submission behavior, checks if the user is logged in, validates all the input fields, and ensures that the cart is not empty. If any validation fails or if the user is not logged in, it displays an appropriate error message and stops the submission process. If all validations pass, it constructs a payload with the user's information and cart items, sends a POST request to the API to place the order, and handles the response accordingly. If the order is successful, it clears the cart, updates the cart count, resets the form, and displays a success message. If there is an error during checkout, it displays an error message and redirects to the login page if necessary.
    event.preventDefault();
    if (!token()) {
      location.href = "login.html?next=checkout"; //the location.href property is set to the login page URL with a query parameter "next=checkout". This redirects the user to the login page if they are not logged in, allowing them to authenticate before proceeding with the checkout process. The "next" parameter indicates that after successful login, the user should be redirected back to the checkout page.
      return;
    }
    if (!fields.map(validate).every(Boolean)) {
      //the map method is used to iterate over each field in the fields array and call the validate function for each field. This returns an array of boolean values indicating whether each field is valid or not. The every method is then called on this array to check if all fields are valid (i.e., all values are true). If any field is invalid (i.e., at least one value is false), the condition evaluates to true, and the code inside the if block is executed.
      setStatus("Correct the highlighted fields before placing your order.");
      return;
    }
    if (!cart.length) {
      setStatus("Your cart is empty. Add a product first.");
      return;
    }
    const payload = {
      //the payload object is constructed to hold the necessary information for placing the order. It includes the user's full name, email, phone number, delivery address, and an array of items in the cart. Each item in the cart is represented as an object containing the product ID and quantity. The payload is structured to match the expected format of the API endpoint for creating orders.
      full_name: document.getElementById("fullname").value.trim(),
      email: document.getElementById("email-co").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      address: document.getElementById("address").value.trim(),
      items: cart.map((item) => ({
        product_id: Number(item.id),
        quantity: item.quantity,
      })),
    };
    const button = form.querySelector("button[type=submit]"); //the submit button element within the checkout form is selected using the querySelector method. This button is used to trigger the form submission and will be disabled during the order placement process to prevent multiple submissions.
    button.disabled = true; //the disabled property of the submit button is set to true, disabling the button and preventing the user from clicking it multiple times while the order is being processed. This helps avoid duplicate orders and ensures that the user cannot submit the form again until the current request is completed.
    button.textContent = "Placing order...";
    try {
      const order = await apiRequest("/orders", {
        //the apiRequest function is called with the endpoint for creating orders and the request options. It sends an HTTP POST request to the API with the constructed payload in the request body. The request body is serialized as a JSON string using JSON.stringify. The function awaits the response from the API, which contains the order details if the order is placed successfully.
        method: "POST",
        body: JSON.stringify(payload),
      });
      cart = [];
      saveCart();
      updateCartCount();
      renderCartPage();
      form.reset();
      setStatus(
        `Order #${order.id} placed successfully. Total: ${money(order.total)}.`,
        "success",
      );
    } catch (error) {
      setStatus(error.message);
      if (/login|required|token/i.test(error.message))
        //this regular expression checks if the error message contains any of the keywords "login", "required", or "token" (case-insensitive). If a match is found, it indicates that the user needs to log in or that there is an issue with the authentication token. In such cases, the user is redirected to the login page with a query parameter indicating that they should be redirected back to the checkout page after successful login.
        location.href = "login.html?next=checkout";
    } finally {
      button.disabled = false;
      button.textContent = "Place order";
    }
  });
}

async function loadProducts() {
  //this function loads the list of products from the API and renders them on the product grid page. It retrieves the product grid element from the DOM and makes an API request to fetch the products. If the request is successful, it updates the global products array and calls the renderProducts function to display the products. If there is an error during the API request, it logs the error to the console and displays an error message in the product grid, informing the user that the products could not be loaded and suggesting that they start the FastAPI server and seed the database.
  const grid = document.getElementById("product-grid");
  if (grid) {
    try {
      products = await apiRequest("/products"); //the apiRequest function is called with the endpoint for fetching the list of products. It sends an HTTP GET request to the API and awaits the response, which is expected to contain an array of product objects in JSON format. The fetched products are then assigned to the global products array, allowing them to be accessed and rendered on the product grid page.
      renderProducts();
    } catch (error) {
      console.error("Could not load products from API:", error);
      grid.innerHTML = `<p class="col-12">Products could not be loaded. Start the FastAPI server and seed the database. (${error.message})</p>`;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  //this event listener is triggered when the DOM content has fully loaded. It initializes the application by updating the cart count, rendering the cart page, setting up event listeners for the product detail button, authentication forms, and checkout form. It also checks if the product grid or product detail elements are present in the DOM and loads the corresponding products or product details accordingly.
  updateCartCount();
  renderCartPage();
  setupDetailButton();
  setupAuthForms();
  setupCheckout();
  if (document.getElementById("product-grid")) loadProducts();
  if (document.getElementById("detail-add-to-cart")) loadProductDetail();
});
