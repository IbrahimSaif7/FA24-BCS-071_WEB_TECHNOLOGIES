"""Insert the eight existing products into MongoDB."""
from database import initialize_database, products_collection, close_database

PRODUCTS = [
    {"id": 1, "name": "Women's Canvas Cruiser Slip On", "color": "Warm White", "price": 75, "image": "images/shoe.png", "badge": "NEW", "description": "A lightweight canvas slip-on made for everyday comfort."},
    {"id": 2, "name": "Women's Cruiser Slip On", "color": "Blizzard", "price": 100, "image": "images/shoe2.png", "badge": "NEW", "description": "An easy everyday slip-on in Blizzard."},
    {"id": 3, "name": "Women's Runner NZ Slip On", "color": "Mushroom", "price": 105, "image": "images/shoe3.png", "badge": "NEW", "description": "A comfortable runner with a clean slip-on design."},
    {"id": 4, "name": "Women's Runner NZ Slip On", "color": "Anthracite", "price": 105, "image": "images/shoe4.png", "badge": "NEW", "description": "A comfortable runner in Anthracite."},
    {"id": 5, "name": "Men's Dasher NZ", "color": "Natural Black", "price": 140, "image": "images/shoe5.png", "badge": "NEW", "description": "A versatile everyday running shoe."},
    {"id": 6, "name": "Men's Tree Runner NZ", "color": "Natural White", "price": 100, "image": "images/shoe6.png", "badge": "", "description": "Tree fiber upper, castor-bean-oil insole and cushioned sole."},
    {"id": 7, "name": "Men's Canvas Cruiser", "color": "Warm White", "price": 75, "image": "images/shoe7.png", "badge": "", "description": "A casual canvas shoe in Warm White."},
    {"id": 8, "name": "Men's Wool Runner NZ", "color": "Dark Grey", "price": 110, "image": "images/shoe8.png", "badge": "", "description": "A soft wool runner in Dark Grey."},
]

if __name__ == "__main__": #if the script is run directly 
    try:
        initialize_database()
        inserted = 0
        for product in PRODUCTS:
            result = products_collection.update_one({"id": product["id"]}, #updates the product document in the products collection with the matching ID, or inserts a new document if no match is found
                                                    {"$setOnInsert": product}, upsert=True)
            if result.upserted_id is not None:
                inserted += 1
        print(f"Seed complete: inserted {inserted} new products.")
        print(f"Total products: {products_collection.count_documents({})}")
    finally:
        close_database()
