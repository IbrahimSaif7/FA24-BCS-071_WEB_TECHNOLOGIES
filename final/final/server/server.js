const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PORT, MONGO_URI, JWT_SECRET } = require("./config");
const { Product, User, Order } = require("./models");
const { requestLogger, requireAuth } = require("./middleware");

const app = express();
app.use(requestLogger);
app.use(express.json());

const text = (value) => (typeof value === "string" ? value.trim() : "");
const makeToken = (user) => jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "2h" });

/* ---------- Products ---------- */
app.get("/api/products", async (req, res) => {
  const products = await Product.find({}, "-_id").lean();
  products.sort((a, b) => Number(a.id) - Number(b.id));
  res.json(products);
});

app.get("/api/products/:id", async (req, res) => {
  const product = await Product.findOne({ id: req.params.id }, "-_id").lean();
  if (!product) return res.status(404).json({ error: "Product not found." });
  res.json(product);
});

/* ---------- Accounts ---------- */
app.post("/api/auth/register", async (req, res) => {
  const name = text(req.body?.name);
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return res.status(400).json({ error: "Name (3+ characters), valid email and password (8+ characters) are required." });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ error: "This email is already registered." });
  }
  const passwordHash = await bcrypt.hash(password, 10); // 10 = salt rounds
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: makeToken(user), user: { name, email } });
});

app.post("/api/auth/login", async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) return res.status(400).json({ error: "Email and password are required." });

  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Wrong email or password." });
  }
  res.json({ token: makeToken(user), user: { name: user.name, email } });
});

/* ---------- Orders (protected) ---------- */
app.post("/api/orders", requireAuth, async (req, res) => {
  const { items, shipping } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }
  const details = {
    fullname: text(shipping?.fullname), email: text(shipping?.email),
    phone: text(shipping?.phone), address: text(shipping?.address)
  };
  if (details.fullname.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email) ||
      !/^03\d{2}-?\d{7}$/.test(details.phone) || details.address.length < 5) {
    return res.status(400).json({ error: "Invalid delivery details." });
  }

  const orderItems = [];
  for (const item of items) {
    const quantity = item?.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: "Quantity must be a whole number from 1 to 10." });
    }
    // The price is read from the database, so the browser cannot change it.
    const product = await Product.findOne({ id: String(item.id) });
    if (!product) return res.status(404).json({ error: `Product ${item.id} not found.` });
    orderItems.push({ productId: product.id, name: product.name, price: product.price, quantity });
  }
  const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const order = await Order.create({ user: req.userId, items: orderItems, shipping: details, total });
  res.status(201).json({ orderId: order.id, total });
});

/* ---------- Frontend, 404 and errors ---------- */
app.use("/api", (req, res) => res.status(404).json({ error: "API route not found." }));
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
  const status = err.status || 500; // e.g. 400 for badly formed JSON
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Server error." : "Bad request." });
});

mongoose.connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)))
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
