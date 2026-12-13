"""MongoDB connection and collection setup."""
import os
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING

load_dotenv()
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "allbirds_store")
client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=5000)
db = client[MONGODB_DATABASE]
products_collection = db["products"]
users_collection = db["users"]
orders_collection = db["orders"]

def initialize_database():
    client.admin.command("ping")
    products_collection.create_index([("id", ASCENDING)], unique=True)
    users_collection.create_index([("email", ASCENDING)], unique=True)
    orders_collection.create_index([("user_id", ASCENDING)])
    orders_collection.create_index([("created_at", ASCENDING)])

def close_database():
    client.close()
