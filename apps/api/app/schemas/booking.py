from pydantic import BaseModel, UUID4, validator
from datetime import datetime
from typing import Optional
from enum import Enum

class BookingType(str, Enum):
    SALON = "SALON"
    DOMICILE = "DOMICILE"

class BookingStatus(str, Enum):
    CONFIRMED = "CONFIRMED"
    CANCELLED_BY_CLIENT = "CANCELLED_BY_CLIENT"
    CANCELLED_BY_PRO = "CANCELLED_BY_PRO"
    DONE = "DONE"

class BookingCreate(BaseModel):
    business_id: UUID4
    service_id: UUID4
    booking_type: BookingType
    commune_id: Optional[int] = None
    start_at: datetime

    @validator('commune_id')
    def validate_commune(cls, v, values):
        if values.get('booking_type') == BookingType.DOMICILE and not v:
            raise ValueError('commune_id is required for DOMICILE bookings')
        return v

class BookingResponse(BaseModel):
    id: UUID4
    business_name: str
    service_name: str
    booking_type: BookingType
    commune_name: Optional[str]
    start_at: datetime
    end_at: datetime
    service_price_amount: int
    travel_fee_amount: int
    total_price_amount: int
    status: BookingStatus
    can_cancel: bool = False

class BookingCancel(BaseModel):
    reason: Optional[str] = None
