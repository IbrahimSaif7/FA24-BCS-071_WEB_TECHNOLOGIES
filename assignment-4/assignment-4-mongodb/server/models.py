"""Helpers for serializing MongoDB documents."""
def serialize_product(document): #takes a MongoDB document representing a product and returns a dictionary with the relevant fields
    return {"id": document["id"], "name": document["name"], "color": document["color"],
            "price": float(document["price"]), "image": document["image"],
            "badge": document.get("badge", ""), "description": document.get("description", "")}

def serialize_user(document): #takes a MongoDB document representing a user and returns a dictionary with the relevant fields
    return {"id": str(document["_id"]), "full_name": document["full_name"], "email": document["email"]}
