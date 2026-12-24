const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    price: { type: Number, required: [true, "Price is required"], min: [0, "Price cannot be below 0"] },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: ["Sneakers", "Slip Ons", "Running"], message: "{VALUE} is not a valid category" },
    },
    image: { type: String },
    description: { type: String },
    stock: { type: Number, min: [0, "Stock cannot be below 0"], default: 10 },
    // used by the product cards
    color: { type: String },
    badge: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
