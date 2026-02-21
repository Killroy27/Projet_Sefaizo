from datetime import datetime, time
from typing import Optional, List, Any
from uuid import UUID
from pydantic import BaseModel

# Service Schemas
class ServiceBase(BaseModel):
    name: str
    description: Optional[str] = None
    price_amount: int
    duration_minutes: int
    
class ServiceCreate(ServiceBase):
    business_id: UUID
    category_id: int
    is_active: bool = True

class Service(ServiceBase):
    id: UUID
    category: str  # Flattened for UI if needed, usually comes as object
    # Spec shows "category": "Coiffure femme" string in example?
    # Spec Page 13: "category": "Coiffure femme"
    # But standard response usually includes ID or nested object.
    # The example response is:
    # { "id": "uuid", "name": "...", "category": "Coiffure femme", "price_amount": 8000, ... }
    # So it returns category NAME string.
    
    class Config:
        from_attributes = True
