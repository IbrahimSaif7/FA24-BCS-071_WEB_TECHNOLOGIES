const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./config");

// Custom middleware 1: log method, URL, status code and time taken.
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`);
  });
  next();
}

// Custom middleware 2: allow the request only with a valid "Authorization: Bearer <token>" header.
function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ error: "Please log in first." });
  }
  try {
    req.userId = jwt.verify(token, JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }
}

module.exports = { requestLogger, requireAuth };
