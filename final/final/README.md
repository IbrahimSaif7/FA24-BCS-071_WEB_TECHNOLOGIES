# Lab Final
Name: Ibrahim
Roll number: FA24-BCS-071
N = 71, P = 9, S = 7, L = 7

## Run
1. Copy `.env.example` to `.env`
2. Set `MONGO_URI` in `.env` (required), `ADMIN_PASSWORD` and `SESSION_SECRET` (required), `PORT` (optional)
3. `npm install`
4. `npm run seed`
5. `npm start`

## Routes
- `GET /` product list; query: `q`, `category`, `sort`, `page`
- `GET /products/:id` product page (styled 404 for a bad or unknown ID)
- `GET /admin/login` login form
- `POST /admin/login` check password
- `POST /admin/logout` destroy session
- `GET /admin/products` admin product list (protected)
- `GET /admin/products/new` new product form
- `POST /admin/products` create product
- `GET /admin/products/:id/edit` edit form
- `POST /admin/products/:id` update product
- `POST /admin/products/:id/delete` delete product
- Any other URL: styled 404 page

## Files added or changed
- `app.js`, `seed.js`, `package.json`, `package-lock.json`, `.gitignore`, `.env.example`, `README.md`
- `config/db.js`, `models/Product.js`, `middleware/requireAdmin.js`
- `routes/products.js`, `routes/admin.js`
- `views/index.ejs`, `views/product.ejs`, `views/404.ejs`, `views/500.ejs`
- `views/partials/header.ejs`, `footer.ejs`, `admin-bar.ejs`
- `views/admin/login.ejs`, `products.ejs`, `form.ejs`
- `public/style.css`, `public/images/` (moved)

## AI tools used
Claude
