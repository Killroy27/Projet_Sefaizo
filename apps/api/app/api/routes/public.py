from typing import Any, List, Optional
from uuid import UUID
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, or_, and_, distinct, func

from app.api import deps
from app.db.session import get_db
from app.models.commune import Commune
from app.models.service import Category
from app.models.business import Business, BusinessCommuneFee, BusinessHour
from app.models.booking import Booking
from app.models.service import Service  # Implicit usage via relationships

from app.schemas.commune import Commune as CommuneSchema
from app.schemas.category import Category as CategorySchema
from app.schemas.business import BusinessCard, BusinessDetail
from app.schemas.service import Service as ServiceSchema
from app.schemas.availability import AvailabilityResponse, TimeSlot

router = APIRouter()

@router.get("/communes", response_model=List[CommuneSchema])
def read_communes(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
) -> Any:
    """
    Retrieve communes.
    """
    return db.query(Commune).offset(skip).limit(limit).all()

@router.get("/categories", response_model=List[CategorySchema])
def read_categories(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
) -> Any:
    """
    Retrieve categories.
    """
    return db.query(Category).offset(skip).limit(limit).all()

@router.get("/search", response_model=dict)
def search_businesses(
    *,
    db: Session = Depends(get_db),
    commune_id: Optional[int] = None,
    category_id: Optional[int] = None,
    mode: Optional[str] = None, # SALON, DOMICILE
    page: int = 1,
    limit: int = 20
) -> Any:
    """
    Search businesses by commune, category, and mode.
    """
    offset = (page - 1) * limit
    
    # Base query for ACTIVE businesses
    query = select(Business).where(Business.status == "ACTIVE")
    
    # Filter by Mode and Commune
    if commune_id:
        salon_condition = and_(Business.is_salon == True, Business.primary_commune_id == commune_id)
        
        if mode == 'SALON':
            query = query.where(salon_condition)
        elif mode == 'DOMICILE':
            query = query.join(BusinessCommuneFee).where(
                Business.is_home_service == True,
                BusinessCommuneFee.commune_id == commune_id,
                BusinessCommuneFee.is_served == True
            )
        else:
            # Complex OR condition: Salon in Commune OR Domicile serving Commune
            query = query.outerjoin(BusinessCommuneFee)
            query = query.where(
                or_(
                    salon_condition,
                    and_(
                        Business.is_home_service == True,
                        BusinessCommuneFee.commune_id == commune_id,
                        BusinessCommuneFee.is_served == True
                    )
                )
            )
            query = query.distinct()
    else:
        # No Commune Filter = Global Search
        if mode == 'SALON':
            query = query.where(Business.is_salon == True)
        elif mode == 'DOMICILE':
            query = query.where(Business.is_home_service == True)
        # else: both allowed, no extra filter needed beyond Status=ACTIVE

    # Filter by Category
    if category_id:
        query = query.join(Service).where(
            Service.category_id == category_id,
            Service.is_active == True
        )
        query = query.distinct()
    
    # Eager load primary commune for display
    query = query.options(selectinload(Business.primary_commune))
    
    # Pagination
    query = query.offset(offset).limit(limit)
    
    # Execute (Sync)
    result = db.execute(query)
    businesses = result.scalars().all()
    
    data = []
    for biz in businesses:
        primary_commune_name = biz.primary_commune.name if biz.primary_commune else "Unknown"
        starting_price = 0 
        
        data.append({
            "id": biz.id,
            "name": biz.name,
            "primary_commune": primary_commune_name,
            "is_salon": biz.is_salon,
            "is_home_service": biz.is_home_service,
            "avatar_url": biz.avatar_url,
            "starting_price": starting_price
        })
    
    return {
        "data": data,
        "total": len(data),
        "page": page,
        "pages": 1
    }

@router.get("/businesses/{id}", response_model=BusinessDetail)
def read_business(
    id: UUID,
    db: Session = Depends(get_db)
) -> Any:
    """
    Get business details.
    """
    query = select(Business).where(Business.id == id).options(
        selectinload(Business.primary_commune),
        selectinload(Business.commune_fees).selectinload(BusinessCommuneFee.commune)
    )
    result = db.execute(query)
    business = result.scalar_one_or_none()
    
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")
        
    # Construct response
    served_communes = []
    if business.commune_fees:
        for fee in business.commune_fees:
            if fee.is_served:
                served_communes.append({
                    "commune_id": fee.commune_id,
                    "commune_name": fee.commune.name,
                    "travel_fee": fee.travel_fee_amount
                })
    
    primary_commune_name = business.primary_commune.name if business.primary_commune else "Unknown"

    return BusinessDetail(
        id=business.id,
        name=business.name,
        description=business.description,
        primary_commune=primary_commune_name,
        address_text=business.address_text,
        phone=business.phone,
        cover_image_url=business.cover_image_url,
        avatar_url=business.avatar_url,
        is_salon=business.is_salon,
        is_home_service=business.is_home_service,
        served_communes=served_communes
    )

@router.get("/businesses/{id}/services", response_model=List[ServiceSchema])
def read_business_services(
    id: UUID,
    db: Session = Depends(get_db)
) -> Any:
    """
    Get business services.
    """
    query = select(Service).where(
        Service.business_id == id,
        Service.is_active == True
    ).options(selectinload(Service.category))
    
    result = db.execute(query)
    services = result.scalars().all()
    
    res = []
    for svc in services:
        res.append(ServiceSchema(
            id=svc.id,
            name=svc.name,
            description=svc.description,
            price_amount=svc.price_amount,
            duration_minutes=svc.duration_minutes,
            category=svc.category.name if svc.category else "Unknown"
        ))
    return res

@router.get("/businesses/{business_id}/availability", response_model=AvailabilityResponse)
def read_availability(
    business_id: UUID,
    date: date = Query(..., description="Date formatted as YYYY-MM-DD"),
    service_id: UUID = Query(..., description="Service ID to check availability for"),
    db: Session = Depends(get_db)
) -> Any:
    """
    Get availability slots for a specific business, service and day.
    """
    # 1. Get Service Duration
    service = db.query(Service).filter(Service.id == service_id, Service.business_id == business_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    duration_min = service.duration_minutes
    
    # 2. Get Business Hours (0=Monday)
    weekday = date.weekday()
    hours = db.query(BusinessHour).filter(
        BusinessHour.business_id == business_id,
        BusinessHour.day_of_week == weekday,
        BusinessHour.is_closed == False
    ).first()
    
    # Empty if closed/no hours
    if not hours:
        return AvailabilityResponse(date=date, service_id=service_id, slots=[])

    # 3. Get existing bookings (CONFIRMED)
    # Define start/end in UTC (assuming Abidjan/Server matches)
    # Note: date is naive. database stores aware (UTC).
    # We construct aware dt in UTC.
    start_dt = datetime.combine(date, hours.start_time).replace(tzinfo=timezone.utc)
    end_dt = datetime.combine(date, hours.end_time).replace(tzinfo=timezone.utc)
    
    bookings = db.query(Booking).filter(
        Booking.business_id == business_id,
        Booking.status == 'CONFIRMED',
        Booking.end_at > start_dt,
        Booking.start_at < end_dt
    ).all()
    
    slots = []
    current_time = start_dt
    
    while current_time + timedelta(minutes=duration_min) <= end_dt:
        slot_end = current_time + timedelta(minutes=duration_min)
        is_available = True
        
        for booking in bookings:
            # Check overlap: (StartA < EndB) and (EndA > StartB)
            if current_time < booking.end_at and slot_end > booking.start_at:
                is_available = False
                break
        
        slots.append(TimeSlot(
            start=current_time.strftime("%H:%M"),
            end=slot_end.strftime("%H:%M"),
            available=is_available
        ))
        
        current_time += timedelta(minutes=15)
        
    return AvailabilityResponse(date=date, service_id=service_id, slots=slots)
