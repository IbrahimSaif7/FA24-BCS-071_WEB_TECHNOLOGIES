const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

router.get("/", async (req, res) => {
  const products = await Product.find();
  res.render("index", { title: "Allbirds clone | Home", products });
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
