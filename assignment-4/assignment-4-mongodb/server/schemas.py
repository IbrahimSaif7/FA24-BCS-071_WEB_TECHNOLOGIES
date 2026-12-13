from pydantic import BaseModel, EmailStr, Field, ConfigDict

class ProductOut(BaseModel):
    id: int
    name: str
    color: str
    price: float
    image: str
    badge: str = ""
    description: str = ""

class RegisterIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    full_name: str = Field(min_length=3, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    full_name: str
    email: EmailStr

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=10)

class OrderCreate(BaseModel):
    items: list[OrderItemIn] = Field(min_length=1)
    full_name: str = Field(min_length=3, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=10, max_length=20)
    address: str = Field(min_length=5, max_length=500)

class OrderOut(BaseModel):
    id: str
    total: float
    status: str
    message: str
