require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Product = require("./models/Product");

// P = (71 mod 5) + 8 = 9 products
// [name, color, price, category, image, stock, description]
const rows = [
  ["Women's Canvas Cruiser Slip On", "Warm White", 75, "Slip Ons", "shoe.png", 12, "A lightweight canvas slip-on made for everyday comfort."],
  ["Women's Cruiser Slip On", "Blizzard", 100, "Slip Ons", "shoe2.png", 5, "An easy everyday slip-on in Blizzard."],
  ["Women's Runner NZ Slip On", "Mushroom", 105, "Slip Ons", "shoe3.png", 0, "A comfortable runner with a clean slip-on design."],
  ["Women's Runner NZ", "Anthracite", 105, "Running", "shoe4.png", 20, "A comfortable runner in Anthracite."],
  ["Men's Dasher NZ", "Natural Black", 140, "Running", "shoe5.png", 15, "A versatile everyday running shoe."],
  ["Men's Tree Runner NZ", "Natural White", 100, "Sneakers", "shoe6.png", 3, "A breathable sneaker knit from eucalyptus tree fiber."],
  ["Men's Wool Runner NZ", "Natural Grey", 110, "Sneakers", "shoe7.png", 18, "A soft, warm sneaker made with merino wool."],
  ["Men's Canvas Cruiser", "Deep Navy", 90, "Sneakers", "shoe8.png", 8, "A casual canvas sneaker for daily wear."],
  ["Men's Tree Dasher", "Jet Black", 135, "Running", "shoe.png", 10, "A supportive running shoe with a breathable upper."],
];

const products = rows.map(([name, color, price, category, image, stock, description]) => ({
  name, color, price, category, image: `images/${image}`, stock, description, badge: "NEW",
}));

async function seed() {
  await connectDB();
  try {
    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log(`Seeded ${products.length} products`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
