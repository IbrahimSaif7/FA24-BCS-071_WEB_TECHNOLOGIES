#ensures incoming data is validated and structured correctly before being processed by the application
from pydantic import BaseModel, EmailStr, Field, ConfigDict 

class ProductOut(BaseModel): #defines a structure of a product returned by api
    id: int
    name: str
    color: str
    price: float
    image: str
    badge: str = ""
    description: str = ""

class RegisterIn(BaseModel): #defines data required to register a user
    model_config = ConfigDict(str_strip_whitespace=True) #ensures that any leading or trailing whitespace in string fields is automatically removed during validation
    full_name: str = Field(min_length=3, max_length=120) #ensures that the full_name field must be between 3 and 120 characters long
    email: EmailStr #ensures that the email field is a valid email address
    password: str = Field(min_length=8, max_length=128) #ensures that the password field must be between 8 and 128 characters long

class LoginIn(BaseModel): #defines data required to login a user
    email: EmailStr #ensures that the email field is a valid email address
    password: str

class UserOut(BaseModel): #defines info returned about a user after successful registration or login
    id: str
    full_name: str
    email: EmailStr

class TokenOut(BaseModel): #defines login response
    access_token: str #represents the token that will be used for authenticating subsequent requests to the API
    token_type: str = "bearer" #default value of "bearer" indicates that the token is a bearer token, which means that it should be included in the Authorization header of HTTP requests to access protected resources on the server
    user: UserOut #defines the structure of the user information returned in the login response, which includes the user's id, full name, and email address

class OrderItemIn(BaseModel): #defines individual items in an order
    product_id: int
    quantity: int = Field(ge=1, le=10) #quantity bw 1 and 10

class OrderCreate(BaseModel): #defines complete order creation request
    items: list[OrderItemIn] = Field(min_length=1) #ensures that the items list must contain at least one item
    full_name: str = Field(min_length=3, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=10, max_length=20)
    address: str = Field(min_length=5, max_length=500)

class OrderOut(BaseModel): #defines response returned after successfully creating an order
    id: str
    total: float
    status: str
    message: str
