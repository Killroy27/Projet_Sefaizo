from pydantic import BaseModel
from datetime import date, time
from typing import List
from uuid import UUID

class TimeSlot(BaseModel):
    start: str  # "09:00"
    end: str    # "10:00"
    available: bool

class AvailabilityResponse(BaseModel):
    date: date
    service_id: UUID
    slots: List[TimeSlot]
