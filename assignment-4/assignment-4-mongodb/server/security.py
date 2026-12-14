import os
from datetime import datetime, timedelta, timezone
import jwt #for creating and verifying JSON Web Tokens (JWTs)
from pwdlib import PasswordHash #for password hashing and verification

password_hash = PasswordHash.recommended() #creates a PasswordHash instance using the recommended hashing algorithm 
ALGORITHM = "HS256" #constants for the JWT algorithm used for signing and verifying tokens
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "development-only-change-this-secret-before-submission") #constants for the JWT secret key used for signing and verifying tokens, retrieved from environment variable or default value
TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")) #constants for the access token expiration time, retrieved from environment variable or default value

def hash_password(password: str) -> str: #hashes text password and returns the hashed password
    return password_hash.hash(password)

def verify_password(password: str, hashed: str) -> bool: #verifies a plain text password against a hashed password
    return password_hash.verify(password, hashed)

def create_access_token(user_id: str) -> str: #creates a JWT access token for a given user ID with an expiration time
    expires = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)
    return jwt.encode({"sub": str(user_id), "exp": expires}, SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> str: #decodes a JWT access token and returns the user ID if the token is valid, raises an error if invalid or expired
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    user_id = payload.get("sub")
    if not user_id:
        raise ValueError("Token has no user ID")
    return str(user_id)

# jwt = json web token