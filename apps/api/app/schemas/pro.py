from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import time, datetime
from uuid import UUID

# -----------------
# Business Schemas
# -----------------
class BusinessCreatePro(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    primary_commune_id: Optional[int] = None
    address_text: Optional[str] = None
    phone: Optional[str] = Field(None, max_length=50)
    is_salon: bool = True
    is_home_service: bool = False

class BusinessUpdatePro(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    address_text: Optional[str] = None
    phone: Optional[str] = Field(None, max_length=50)
    is_salon: Optional[bool] = None
    is_home_service: Optional[bool] = None

class BusinessProResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    primary_commune_id: Optional[int]
    address_text: Optional[str]
    phone: Optional[str]
    cover_image_url: Optional[str]
    avatar_url: Optional[str]
    is_salon: bool
    is_home_service: bool
    status: str
    created_at: datetime
    services_count: Optional[int] = 0
    bookings_count: Optional[int] = 0

    class Config:
        from_attributes = True

# -----------------
# Service Schemas
# -----------------
class ServiceCreatePro(BaseModel):
    business_id: UUID
    category_id: int
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    price_amount: int = Field(..., ge=0)
    duration_minutes: int = Field(...) # 30, 45, 60, 90, 120

class ServiceUpdatePro(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    price_amount: Optional[int] = Field(None, ge=0)
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None

class ServiceProResponse(BaseModel):
    id: UUID
    business_id: UUID
    category_id: int
    category_name: Optional[str] = None
    name: str
    description: Optional[str]
    price_amount: int
    duration_minutes: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# -----------------
# Home Service Fees Schemas
# -----------------
class FeeItemPro(BaseModel):
    commune_id: int
    travel_fee_amount: int = Field(..., ge=0)
    is_served: bool = True

class HomeServiceFeesBatchPro(BaseModel):
    business_id: UUID
    fees: List[FeeItemPro]

class FeeResponsePro(BaseModel):
    commune_id: int
    commune_name: Optional[str] = None
    travel_fee_amount: int
    is_served: bool

    class Config:
        from_attributes = True


# -----------------
# Business Hours Schemas
# -----------------
class HourItemPro(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)
    start_time: time
    end_time: time
    is_closed: bool = False

class BusinessHoursBatchPro(BaseModel):
    business_id: UUID
    hours: List[HourItemPro]

class HourResponsePro(BaseModel):
    day_of_week: int
    start_time: time
    end_time: time
    is_closed: bool

    class Config:
        from_attributes = True


# -----------------
# Booking Schemas
# -----------------
class BookingProResponse(BaseModel):
    id: UUID
    client_name: Optional[str] = None
    service_name: Optional[str] = None
    booking_type: str
    commune_name: Optional[str] = None
    start_at: datetime
    end_at: datetime
    service_price_amount: int
    travel_fee_amount: int
    total_price_amount: int
    status: str
    cancellation_reason: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class BookingCancelPro(BaseModel):
    reason: str = Field(..., min_length=1)
