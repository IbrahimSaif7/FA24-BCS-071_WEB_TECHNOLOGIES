const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

const products = [
  { id: 1, name: 'Laptop', price: 145000 },
  { id: 2, name: 'Wireless Mouse', price: 1800 },
  { id: 3, name: 'Mechanical Keyboard', price: 7500 },
  { id: 4, name: 'Headphones', price: 5200 },
  { id: 5, name: 'Smart Watch', price: 9900 }
];

// Serves public/index.html from the same origin, so CORS is not needed
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/products', (req, res) => {
  res.status(200).json(products);
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
