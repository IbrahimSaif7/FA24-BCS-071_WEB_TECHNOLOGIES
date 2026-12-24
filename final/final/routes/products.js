const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

// Personal numbers for N = 71
const PAGE_SIZE = 7; // S = (N mod 4) + 4
const LOW_STOCK = 7; // L = (N mod 6) + 2

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
};

// Make characters such as ( . * match literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", async (req, res) => {
  // ?q=a&q=b would give an array, so accept strings only
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category : "";
  const sort = Object.hasOwn(SORTS, req.query.sort) ? req.query.sort : "newest";

  const filter = {};
  if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };
  if (category) filter.category = category;

  const [total, categories, allCount] = await Promise.all([
    Product.countDocuments(filter),
    Product.distinct("category"),
    Product.countDocuments(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  let page = Number(req.query.page);
  if (!Number.isInteger(page) || page < 1) page = 1;
  if (page > totalPages) page = totalPages;

  const products = await Product.find(filter)
    .sort(SORTS[sort])
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  // Every page link keeps the current q, category and sort
  const pageUrl = (n) => `/?${new URLSearchParams({ q, category, sort, page: n })}#best-sellers`;

  res.render("index", {
    title: "Allbirds clone | Home",
    products, categories, q, category, sort, page, total, totalPages, allCount, pageUrl,
    lowStock: LOW_STOCK,
  });
});

router.get("/products/:id", async (req, res) => {
  const { id } = req.params;
  // An invalid ID would make findById throw a CastError, so check it first
  const product = mongoose.isValidObjectId(id) ? await Product.findById(id) : null;

  if (!product) {
    return res.status(404).render("404", {
      title: "Product not found",
      heading: "Product not found",
      message: "The product you are looking for does not exist.",
    });
  }
  res.render("product", { title: `Allbirds clone | ${product.name}`, product });
});

module.exports = router;
