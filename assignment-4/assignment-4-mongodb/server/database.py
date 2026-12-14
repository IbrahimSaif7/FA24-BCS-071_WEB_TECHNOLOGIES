"""MongoDB connection and collection setup."""
import os
from dotenv import load_dotenv #reads env file
from pymongo import MongoClient, ASCENDING  #establish connection to MongoDB and import ASCENDING for indexing

load_dotenv() #load environment variables from .env file
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")  #look db url in env file, if not found use default localhost url
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "allbirds_store") #look db name in env file, if not found use default db name "allbirds_store"
client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=5000) #create a MongoClient clint and a timeout of 5000 milliseconds
db = client[MONGODB_DATABASE] #select the database specified in the environment variable or default to "allbirds_store"
products_collection = db["products"] #create a collection named "products" in the selected database
users_collection = db["users"] #create a collection named "users" in the selected database
orders_collection = db["orders"] #create a collection named "orders" in the selected database

def initialize_database():
    client.admin.command("ping") #check if the MongoDB server is reachable by sending a ping
    products_collection.create_index([("id", ASCENDING)], unique=True) #create an index on the "id" field of the products collection to ensure uniqueness 
    users_collection.create_index([("email", ASCENDING)], unique=True) #create an index on the "email" field of the users collection to ensure uniqueness
    orders_collection.create_index([("user_id", ASCENDING)]) #create an index on the "user_id" field of the orders collection for efficient querying
    orders_collection.create_index([("created_at", ASCENDING)]) #create an index on the "created_at" field of the orders collection for efficient querying

def close_database():
    client.close() #close the MongoDB client connection when the application is shutting down
