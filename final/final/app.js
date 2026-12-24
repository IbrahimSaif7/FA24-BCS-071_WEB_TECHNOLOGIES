require("dotenv").config();
const path = require("path");
const express = require("express");
const connectDB = require("./config/db");
// Temporary data source; replaced by MongoDB in Task 3
const products = require("./data/products.json");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.render("index", { title: "Allbirds clone | Home", products });
});

app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).send("Product not found");
  res.render("product", { title: `Allbirds clone | ${product.name}`, product });
});

// Start listening only after the database is connected
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
