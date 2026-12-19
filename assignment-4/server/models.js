const { Schema, model } = require("mongoose");

const Product = model("Product", new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  color: String,
  price: { type: Number, required: true, min: 0 },
  image: String,
  badge: String,
  description: String
}, { versionKey: false }));

// Only the bcrypt hash is stored, never the plain password.
const User = model("User", new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true }));

const Order = model("Order", new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  items: [{ _id: false, productId: String, name: String, price: Number, quantity: Number }],
  shipping: { fullname: String, email: String, phone: String, address: String },
  total: Number
}, { timestamps: true }));

module.exports = { Product, User, Order };
