from datetime import time
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel


class BusinessServedCommune(BaseModel):
    commune_id: int
    commune_name: str
    travel_fee: int


class BusinessBase(BaseModel):
    name: str
    description: Optional[str] = None
    primary_commune: str  # Name
    address_text: Optional[str] = None
    phone: Optional[str] = None
    cover_image_url: Optional[str] = None
    avatar_url: Optional[str] = None
    is_salon: bool = True
    is_home_service: bool = False


class BusinessCard(BaseModel):
    id: UUID
    name: str
    primary_commune: str
    is_salon: bool
    is_home_service: bool
    avatar_url: Optional[str] = None
    starting_price: Optional[int] = None       # Calculated
    average_rating: Optional[float] = None     # Calculated from reviews
    review_count: int = 0

    class Config:
        from_attributes = True


class BusinessDetail(BusinessBase):
    id: UUID
    served_communes: List[BusinessServedCommune] = []
    average_rating: Optional[float] = None     # Calculated from reviews
    review_count: int = 0

    class Config:
        from_attributes = True
