from pydantic import BaseModel
from typing import Optional

class CategoryBase(BaseModel):
    name: str
    slug: str
    icon: Optional[str] = None

class Category(CategoryBase):
    id: int

    class Config:
        from_attributes = True
