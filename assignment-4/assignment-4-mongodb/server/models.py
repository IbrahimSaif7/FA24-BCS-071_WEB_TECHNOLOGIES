"""Helpers for serializing MongoDB documents."""
def serialize_product(document):
    return {"id": document["id"], "name": document["name"], "color": document["color"],
            "price": float(document["price"]), "image": document["image"],
            "badge": document.get("badge", ""), "description": document.get("description", "")}

def serialize_user(document):
    return {"id": str(document["_id"]), "full_name": document["full_name"], "email": document["email"]}
