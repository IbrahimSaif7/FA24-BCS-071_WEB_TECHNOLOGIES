# Server (Node.js + Express + MongoDB)

Needs Node.js 18+ and MongoDB running locally (database `allbirds`, created automatically).
Collections: `products`, `users`, `orders`.

    cd server
    npm install
    npm run seed      # load the products (run once)
    npm start         # open http://localhost:5000

Optional environment variables: `PORT`, `MONGO_URI` (for example an Atlas string), `JWT_SECRET`.

Routes: `GET /api/products`, `GET /api/products/:id`, `POST /api/auth/register`,
`POST /api/auth/login`, `POST /api/orders` (needs `Authorization: Bearer <token>`).
