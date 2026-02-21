from pydantic import BaseModel
from typing import Optional

class CommuneBase(BaseModel):
    name: str
    slug: str

class Commune(CommuneBase):
    id: int

    class Config:
        from_attributes = True
