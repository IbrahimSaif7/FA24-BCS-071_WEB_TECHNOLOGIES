// Run once (npm run seed) to copy the eight products into MongoDB.
const mongoose = require("mongoose");
const { MONGO_URI } = require("./config");
const { Product } = require("./models");

async function seed() {
  await mongoose.connect(MONGO_URI);
  await Product.deleteMany({});
  await Product.insertMany(require("./seed-data.json"));
  console.log("Products added to the database.");
  await mongoose.disconnect();
}
seed().catch((error) => { console.error(error); process.exit(1); });
