from contextlib import asynccontextmanager #context manager for managing the lifespan of the FastAPI application
from datetime import datetime, timezone
from bson import ObjectId #import to work with MongoDB document IDs
from bson.errors import InvalidId #import to handle invalid ObjectId errors
from pymongo.errors import DuplicateKeyError #import to handle duplicate key errors when inserting documents into MongoDB
import jwt

from fastapi import FastAPI, Depends, HTTPException, status, Request #import FastAPI class to create the application, Depends for dependency injection, HTTPException for raising HTTP errors, status for HTTP status codes, and Request for accessing request data
from fastapi.middleware.cors import CORSMiddleware 
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from database import initialize_database, close_database, products_collection, users_collection, orders_collection
from models import serialize_product, serialize_user
from schemas import ProductOut, RegisterIn, LoginIn, TokenOut, UserOut, OrderCreate, OrderOut
from security import hash_password, verify_password, create_access_token, decode_access_token

@asynccontextmanager 
async def lifespan(app: FastAPI): #manages startup and shutdown
    initialize_database() #database is initialized when the application starts up
    yield  #application continues to runs and handles requests
    close_database() #database connection is closed when the application shuts down

app = FastAPI(title="Allbirds Store API (MongoDB)", version="2.0.0", lifespan=lifespan) #creates a FastAPI application 
app.add_middleware( #adds middleware to the FastAPI application to handle Cross-Origin Resource Sharing (CORS) requests from specified origins
    CORSMiddleware, #cross-origin resource sharing (CORS) middleware to allow requests from specified origins
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500", #allow requests from specified origins
                   "http://127.0.0.1:5501", "http://localhost:5501",
                   "http://127.0.0.1:8001", "http://localhost:8001"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"], #allow_credentials=True allows cookies and authentication headers to be included in cross-origin requests, allow_methods=["*"] allows all HTTP methods (GET, POST, PUT, DELETE, etc.) to be used in cross-origin requests, and allow_headers=["*"] allows all headers to be included in cross-origin requests
)

# Custom middleware: logs the method, path and response status of every request.
@app.middleware("http") #runs middleware for http requests
async def request_logger(request: Request, call_next): #logs the HTTP method, URL path, and response status code for each incoming request to the FastAPI application
    response = await call_next(request) #response is obtained by calling the next middleware or route handler in the chain
    print(f"{request.method} {request.url.path} -> {response.status_code}") #prints the HTTP method, URL path, and response status code to the console for logging purposes
    return response

bearer_scheme = HTTPBearer(auto_error=False) #configures the HTTPBearer security scheme to extract the token from the Authorization header of incoming requests, auto_error=False allows requests without a token to proceed without raising an error

def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)): #retrieves and validates the current user based on the provided JWT access token 
    if credentials is None: #check if credentials exist
        raise HTTPException(status_code=401, detail="Login required") #access denied if no credentials are provided
    try:
        user_id = decode_access_token(credentials.credentials) #token is verified and user id retrieved
        if not ObjectId.is_valid(user_id): #validates the user id is a valid ObjectId in mongodb
            raise ValueError("Invalid user ID") 
    except (jwt.InvalidTokenError, ValueError): #raises an HTTPException with a 401 status code and a detail message indicating that the token is invalid or expired if the token is invalid or expired
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = users_collection.find_one({"_id": ObjectId(user_id)}) #finds the user document in the users collection based on the user ID retrieved from the token
    if user is None:
        raise HTTPException(status_code=401, detail="User account not found")
    return user

@app.get("/") # endpoint that checks if api is running
def root():
    return {"message": "Allbirds Store API is running with MongoDB", "docs": "/docs"}

@app.get("/api/products", response_model=list[ProductOut]) #gets a list of all products in the products collection, serializes each product document using the serialize_product function, and returns the serialized list as the response
def list_products():
    docs = products_collection.find({}, {"_id": 0}).sort("id", 1)
    return [serialize_product(doc) for doc in docs]

@app.get("/api/products/{product_id}", response_model=ProductOut) #gets a specific product by its ID, serializes the product document using the serialize_product function, and returns the serialized product as the response. If the product is not found, raises an HTTPException with a 404 status code and a detail message indicating that the product was not found
def get_product(product_id: int):
    product = products_collection.find_one({"id": product_id}, {"_id": 0})
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(product)

@app.post("/api/auth/register", response_model=UserOut, status_code=status.HTTP_201_CREATED) #registers a new user by hashing the provided password, creating a user document, and inserting it into the users collection. If the email already exists, raises an HTTPException with a 400 status code and a detail message indicating that an account with this email already exists. Returns the serialized user document as the response
def register(data: RegisterIn):
    user_doc = {
        "full_name": data.full_name.strip(),
        "email": str(data.email).lower(),
        "password_hash": hash_password(data.password),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = users_collection.insert_one(user_doc) #inserts the user document into the users collection
    except DuplicateKeyError: #if the email already exists, raises an HTTPException with a 400 status code and a detail message indicating that an account with this email already exists
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    user_doc["_id"] = result.inserted_id #updates the user document with the inserted ID returned by MongoDB after successful insertion
    return serialize_user(user_doc)

@app.post("/api/auth/login", response_model=TokenOut) #logs in a user by verifying the provided email and password against the stored user document in the users collection. If the email or password is incorrect, raises an HTTPException with a 401 status code and a detail message indicating that the email or password is incorrect. If successful, creates a JWT access token for the user and returns it along with the serialized user document as the response
def login(data: LoginIn):
    user = users_collection.find_one({"email": str(data.email).lower()}) #finds the user document in the users collection based on the provided email 
    if user is None or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {"access_token": create_access_token(str(user["_id"])), #returns a dictionary containing the access token, token type, and serialized user document as the response
            "token_type": "bearer", "user": serialize_user(user)}

@app.get("/api/auth/me", response_model=UserOut) #returns the serialized user document of the currently authenticated user based on the provided JWT access token. If the token is invalid or expired, raises an HTTPException with a 401 status code and a detail message indicating that login is required or that the token is invalid or expired
def who_am_i(user=Depends(get_current_user)): #retrieves the current user based on the provided JWT access token
    return serialize_user(user)

@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED) #creates a new order for the currently authenticated user based on the provided order data. It retrieves the prices of the products from the products collection to ensure that the prices are not trusted from the client side. If any product is not found, raises an HTTPException with a 404 status code and a detail message indicating that the product was not found. Returns the serialized order document as the response
def create_order(data: OrderCreate, user=Depends(get_current_user)): #retrieves the current user based on the provided JWT access token
    # Do not trust prices sent by the browser: retrieve each price from MongoDB.
    order_items = [] #initializes an empty list to store the order items
    total = 0.0
    for item in data.items: #iterates over each item in the order data provided by the client
        product = products_collection.find_one({"id": item.product_id}) #retrieves the product document from the products collection based on the product ID provided in the order item
        if product is None:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} was not found")
        price = float(product["price"]) #retrieves the price of the product from the product document and converts it to a float
        total += price * item.quantity
        order_items.append({"product_id": product["id"], "product_name": product["name"], #appends a dictionary representing the order item to the order_items list, including the product ID, product name, unit price, and quantity
                            "unit_price": price, "quantity": item.quantity})
    order_doc = { #creates a dictionary representing the order document to be inserted into the orders collection, including the user ID, full name, email, phone, address, order items, total price, status, and creation timestamp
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
    result = orders_collection.insert_one(order_doc) #inserts the order document into the orders collection and retrieves the result of the insertion, which includes the inserted ID of the new order document
    return {"id": str(result.inserted_id), "total": order_doc["total"], #returns a dictionary containing the order ID, total price, status, and a success message as the response
            "status": order_doc["status"], "message": "Your order has been placed successfully"}

@app.get("/api/orders/my-orders") #retrieves the list of orders placed by the currently authenticated user based on the provided JWT access token. It queries the orders collection for documents matching the user ID and sorts them in descending order of creation timestamp. Returns a list of serialized order documents as the response
def my_orders(user=Depends(get_current_user)): #retrieves the current user based on the provided JWT access token
    docs = orders_collection.find({"user_id": user["_id"]}).sort("created_at", -1) #retrieves the order documents from the orders collection that match the user ID of the currently authenticated user and sorts them in descending order of creation timestamp
    return [{"id": str(o["_id"]), "total": o["total"], "status": o["status"], #returns a list of dictionaries representing the serialized order documents, including the order ID, total price, status, creation timestamp, and order items
             "created_at": o["created_at"], "items": o["items"]} for o in docs]
