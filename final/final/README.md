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
- Any other URL: styled 404 page

## AI tools used
Claude
