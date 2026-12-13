# Assignment 4 – Allbirds E-Commerce Website

## Project Overview

This project is an extension of the e-commerce website developed in Assignment 2, using the same reference website.

The project includes a frontend website and a backend REST API developed using FastAPI and MongoDB.

## Technologies Used

**Frontend**

- HTML
- CSS
- JavaScript
- Bootstrap

**Backend**

- Python
- FastAPI
- PyMongo
- JWT Authentication
- Argon2 Password Hashing

**Database**

- MongoDB

## Project Structure

```text
assignment-4/
│
├── index.html
├── product.html
├── style.css
├── script.js
├── images/
│
├── server/
│   ├── main.py
│   ├── database.py
│   ├── security.py
│   ├── seed_db.py
│   ├── requirements.txt
│   ├── .env.example
│   └── ...
│
├── README.md
└── .gitignore
```

## Backend Setup and Installation

### 1. Install Prerequisites

Make sure the following are installed:

- Python 3.13
- MongoDB Community Server
- MongoDB Compass (optional, for viewing database records)

### 2. Start MongoDB

Make sure the MongoDB service is running.

On Windows, open PowerShell as Administrator and run:

```powershell
net start MongoDB
```

### 3. Navigate to the Server Folder

```powershell
cd server
```

### 4. Create a Virtual Environment

```powershell
py -3.13 -m venv .venv
```

### 5. Install Dependencies

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 6. Configure Environment Variables

Copy `.env.example` and rename the copy to `.env`.

Configure the following variables:

```env
MONGODB_URL=mongodb://localhost:27017
MONGODB_DATABASE=allbirds_store
JWT_SECRET_KEY=replace_with_a_long_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Use a long, private secret key for JWT authentication.

### 7. Seed the Database

Run:

```powershell
.\.venv\Scripts\python.exe seed_db.py
```

This inserts the initial product data into MongoDB.

### 8. Start the Backend Server

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

The backend runs at:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

## Running the Frontend

Open a second terminal in the main project folder and run:

```powershell
py -m http.server 5500
```

Open the website at:

`http://localhost:5500`

Make sure the backend and MongoDB are running while using the website.

## API Endpoints

| Method | Endpoint                | Description                              |
| ------ | ----------------------- | ---------------------------------------- |
| GET    | `/api/products`         | Retrieve all products                    |
| GET    | `/api/products/{id}`    | Retrieve a product by ID                 |
| POST   | `/api/auth/register`    | Register a new user                      |
| POST   | `/api/auth/login`       | Log in a user                            |
| POST   | `/api/orders`           | Place an order (authentication required) |
| GET    | `/api/orders/my-orders` | View the logged-in user's orders         |

## Authentication and Security

- User passwords are hashed using Argon2 before being stored.
- JWT tokens are used for user authentication.
- Protected endpoints require a valid authentication token.
- Environment variables are used for database and authentication configuration.

## Database

The project uses MongoDB with the database name `allbirds_store`.

The database contains collections for:

- Products
- Users
- Orders

The initial product records can be inserted by running the database seeding script.

## Assignment Reference

This project uses the same reference website as Assignment 2, with additional backend functionality, database integration, user authentication, and order management.
