const express = require("express");
const mongoose = require("mongoose");
const requireAdmin = require("../middleware/requireAdmin");
const Product = require("../models/Product");

const router = express.Router();
const loginTitle = "Allbirds clone | Admin login";

router.get("/login", (req, res) => {
  res.render("admin/login", { title: loginTitle, error: req.flash("error")[0] });
});

router.post("/login", (req, res, next) => {
  const password = req.body?.password;
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).render("admin/login", { title: loginTitle, error: "Wrong password" });
  }
  // A new session ID on login prevents session fixation
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.isAdmin = true;
    res.redirect("/admin/products");
  });
});

// Every route below this line needs a logged-in admin
router.use(requireAdmin);

router.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("connect.sid");
    res.redirect("/admin/login");
  });
});

// Take only the expected fields from the form, never the whole req.body
function readForm(body = {}) {
  const fields = ["name", "price", "category", "stock", "color", "image", "description"];
  const data = Object.fromEntries(fields.map((f) => [f, String(body[f] ?? "")]));
  data.image = data.image.trim().replace(/^\/+/, "");
  return data;
}

// A blank stock box means the schema default of 10
const toDoc = (values) => ({ ...values, stock: values.stock.trim() === "" ? 10 : values.stock });

function showForm(res, { status = 200, product = null, values, errors = [] }) {
  res.status(status).render("admin/form", {
    title: product ? "Allbirds clone | Edit product" : "Allbirds clone | New product",
    action: product ? `/admin/products/${product._id}` : "/admin/products",
    heading: product ? "Edit product" : "New product",
    categories: Product.schema.path("category").enumValues,
    values,
    errors,
  });
}

// Shows the form again for bad input; anything else goes to the error handler
function handleError(err, res, options) {
  if (err.name !== "ValidationError" && err.name !== "CastError") throw err;
  const errors = err.errors ? Object.values(err.errors).map((e) => e.message) : [err.message];
  showForm(res, { ...options, status: 422, errors });
}

// Loads the product for /:id routes, or shows the 404 page
async function findProduct(req, res, next) {
  const { id } = req.params;
  req.product = mongoose.isValidObjectId(id) ? await Product.findById(id) : null;
  if (req.product) return next();
  res.status(404).render("404", {
    title: "Product not found",
    heading: "Product not found",
    message: "The product you are looking for does not exist.",
  });
}

router.get("/products", async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1, _id: -1 });
  res.render("admin/products", {
    title: "Allbirds clone | Admin",
    products,
    success: req.flash("success")[0],
  });
});

router.get("/products/new", (req, res) => {
  showForm(res, { values: { stock: 10 } });
});

router.post("/products", async (req, res) => {
  const values = readForm(req.body);
  try {
    await Product.create(toDoc(values));
  } catch (err) {
    return handleError(err, res, { values });
  }
  req.flash("success", "Product created");
  res.redirect("/admin/products");
});

router.get("/products/:id/edit", findProduct, (req, res) => {
  showForm(res, { product: req.product, values: req.product });
});

router.post("/products/:id", findProduct, async (req, res) => {
  const values = readForm(req.body);
  try {
    await Product.findByIdAndUpdate(req.params.id, toDoc(values), { runValidators: true });
  } catch (err) {
    return handleError(err, res, { product: req.product, values });
  }
  req.flash("success", "Product updated");
  res.redirect("/admin/products");
});

router.post("/products/:id/delete", findProduct, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  req.flash("success", "Product deleted");
  res.redirect("/admin/products");
});

module.exports = router;
