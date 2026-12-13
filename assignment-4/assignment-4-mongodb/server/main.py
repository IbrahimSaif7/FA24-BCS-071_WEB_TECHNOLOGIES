from contextlib import asynccontextmanager
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import DuplicateKeyError
import jwt

from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from database import initialize_database, close_database, products_collection, users_collection, orders_collection
from models import serialize_product, serialize_user
from schemas import ProductOut, RegisterIn, LoginIn, TokenOut, UserOut, OrderCreate, OrderOut
from security import hash_password, verify_password, create_access_token, decode_access_token

@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield
    close_database()

app = FastAPI(title="Allbirds Store API (MongoDB)", version="2.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500",
                   "http://127.0.0.1:5501", "http://localhost:5501",
                   "http://127.0.0.1:8001", "http://localhost:8001"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

# Custom middleware: logs the method, path and response status of every request.
@app.middleware("http")
async def request_logger(request: Request, call_next):
    response = await call_next(request)
    print(f"{request.method} {request.url.path} -> {response.status_code}")
    return response

bearer_scheme = HTTPBearer(auto_error=False)

def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Login required")
    try:
        user_id = decode_access_token(credentials.credentials)
        if not ObjectId.is_valid(user_id):
            raise ValueError("Invalid user ID")
    except (jwt.InvalidTokenError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = users_collection.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise HTTPException(status_code=401, detail="User account not found")
    return user

@app.get("/")
def root():
    return {"message": "Allbirds Store API is running with MongoDB", "docs": "/docs"}

@app.get("/api/products", response_model=list[ProductOut])
def list_products():
    docs = products_collection.find({}, {"_id": 0}).sort("id", 1)
    return [serialize_product(doc) for doc in docs]

@app.get("/api/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int):
    product = products_collection.find_one({"id": product_id}, {"_id": 0})
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(product)

@app.post("/api/auth/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn):
    user_doc = {
        "full_name": data.full_name.strip(),
        "email": str(data.email).lower(),
        "password_hash": hash_password(data.password),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = users_collection.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    user_doc["_id"] = result.inserted_id
    return serialize_user(user_doc)

@app.post("/api/auth/login", response_model=TokenOut)
def login(data: LoginIn):
    user = users_collection.find_one({"email": str(data.email).lower()})
    if user is None or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {"access_token": create_access_token(str(user["_id"])),
            "token_type": "bearer", "user": serialize_user(user)}

@app.get("/api/auth/me", response_model=UserOut)
def who_am_i(user=Depends(get_current_user)):
    return serialize_user(user)

@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(data: OrderCreate, user=Depends(get_current_user)):
    # Do not trust prices sent by the browser: retrieve each price from MongoDB.
    order_items = []
    total = 0.0
    for item in data.items:
        product = products_collection.find_one({"id": item.product_id})
        if product is None:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} was not found")
        price = float(product["price"])
        total += price * item.quantity
        order_items.append({"product_id": product["id"], "product_name": product["name"],
                            "unit_price": price, "quantity": item.quantity})
    order_doc = {
        "user_id": user["_id"],
        "full_name": data.full_name.strip(),
        "email": str(data.email).lower(),
        "phone": data.phone.strip(),
        "address": data.address.strip(),
        "items": order_items,
        "total": round(total, 2),
        "status": "placed",
        "created_at": datetime.now(timezone.utc),
    }
    result = orders_collection.insert_one(order_doc)
    return {"id": str(result.inserted_id), "total": order_doc["total"],
            "status": order_doc["status"], "message": "Your order has been placed successfully"}

@app.get("/api/orders/my-orders")
def my_orders(user=Depends(get_current_user)):
    docs = orders_collection.find({"user_id": user["_id"]}).sort("created_at", -1)
    return [{"id": str(o["_id"]), "total": o["total"], "status": o["status"],
             "created_at": o["created_at"], "items": o["items"]} for o in docs]
