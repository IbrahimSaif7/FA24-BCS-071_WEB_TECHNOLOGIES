const express = require("express");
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

router.get("/products", async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.render("admin/products", { title: "Allbirds clone | Admin", products });
});

module.exports = router;
