// Lets the request through only if the session belongs to a logged-in admin
function requireAdmin(req, res, next) {
  if (req.session.isAdmin) return next();
  req.flash("error", "Please log in first");
  res.redirect("/admin/login");
}

module.exports = requireAdmin;
