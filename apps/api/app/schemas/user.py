from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from uuid import UUID

# Shared properties
class UserBase(BaseModel):
    email: EmailStr

# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str
    role: str = Field(..., pattern="^(CLIENT|PRO|ADMIN)$")
    first_name: str
    last_name: str
    phone: str

# Properties to return via API
class User(UserBase):
    id: UUID
    role: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    
    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str
