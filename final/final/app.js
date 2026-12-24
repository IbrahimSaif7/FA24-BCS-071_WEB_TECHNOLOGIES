require("dotenv").config();
const path = require("path");
const express = require("express");
const session = require("express-session");
const flash = require("connect-flash");
const connectDB = require("./config/db");
const productRoutes = require("./routes/products");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.use(express.urlencoded({ extended: false }));

if (!process.env.SESSION_SECRET) {
  console.error("SESSION_SECRET is missing from .env");
  process.exit(1);
}
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" },
  })
);
app.use(flash());
app.use((req, res, next) => {
  res.locals.isAdmin = Boolean(req.session.isAdmin);
  next();
});

app.use("/admin", adminRoutes);
app.use("/", productRoutes);

// Catch-all for unknown URLs
app.use((req, res) => {
  res.status(404).render("404", {
    title: "Page not found",
    heading: "Page not found",
    message: "There is nothing at this address.",
  });
});

// Error handler: four parameters, registered last
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).render("500", { title: "Server error" });
});

// Start listening only after the database is connected
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
