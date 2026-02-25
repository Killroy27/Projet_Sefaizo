import logging
from uuid import UUID
from fastapi import APIRouter, Depends, Query, HTTPException, status, Response, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from typing import List, Any, Optional
from datetime import datetime, date

from app.core.email import queue_email

from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.business import Business, BusinessCommuneFee, BusinessHour
from app.models.service import Service, Category
from app.models.booking import Booking
from app.models.commune import Commune

from app.schemas.pro import (
    BusinessCreatePro, BusinessUpdatePro, BusinessProResponse,
    ServiceCreatePro, ServiceUpdatePro, ServiceProResponse,
    HomeServiceFeesBatchPro, FeeResponsePro,
    BusinessHoursBatchPro, HourResponsePro,
    BookingCancelPro, BookingProResponse
)

logger = logging.getLogger(__name__)

router = APIRouter()

def require_pro(current_user: User = Depends(get_current_user)):
    if current_user.role != "PRO":
        raise HTTPException(status_code=403, detail="Not enough permissions. Must be a PRO.")
    return current_user

def get_pro_business(db: Session, user_id: UUID) -> Business:
    business = db.query(Business).filter(Business.owner_user_id == user_id).first()
    if not business:
        raise HTTPException(status_code=404, detail="Pro business not found")
    return business

# ==========================================
# 1. Business
# ==========================================

@router.post("/business", response_model=BusinessProResponse, status_code=status.HTTP_201_CREATED)
def create_business(
    data: BusinessCreatePro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    # If the user already has a business, update it instead of throwing an error
    existing = db.query(Business).filter(Business.owner_user_id == current_user.id).first()
    if existing:
        existing.name               = data.name
        existing.description        = data.description
        existing.primary_commune_id = data.primary_commune_id
        existing.address_text       = data.address_text
        existing.phone              = data.phone
        existing.is_salon           = data.is_salon
        existing.is_home_service    = data.is_home_service
        db.commit()
        db.refresh(existing)
        setattr(existing, 'services_count', 0)
        setattr(existing, 'bookings_count', 0)
        return existing

    business = Business(
        owner_user_id=current_user.id,
        name=data.name,
        description=data.description,
        primary_commune_id=data.primary_commune_id,
        address_text=data.address_text,
        phone=data.phone,
        is_salon=data.is_salon,
        is_home_service=data.is_home_service,
        status="ACTIVE"
    )
    db.add(business)
    db.commit()
    db.refresh(business)
    
    # We return counts as 0
    setattr(business, 'services_count', 0)
    setattr(business, 'bookings_count', 0)
    return business


@router.get("/business", response_model=BusinessProResponse)
def get_business(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    services_count = db.query(func.count(Service.id)).filter(Service.business_id == business.id, Service.is_active == True).scalar()
    bookings_count = db.query(func.count(Booking.id)).filter(Booking.business_id == business.id).scalar()
    
    setattr(business, 'services_count', services_count)
    setattr(business, 'bookings_count', bookings_count)
    return business


@router.put("/business", response_model=BusinessProResponse)
def update_business(
    data: BusinessUpdatePro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(business, field, value)
        
    db.commit()
    db.refresh(business)
    
    services_count = db.query(func.count(Service.id)).filter(Service.business_id == business.id, Service.is_active == True).scalar()
    bookings_count = db.query(func.count(Booking.id)).filter(Booking.business_id == business.id).scalar()
    setattr(business, 'services_count', services_count)
    setattr(business, 'bookings_count', bookings_count)
    
    return business


# ==========================================
# 2. Services
# ==========================================

@router.post("/services", response_model=ServiceProResponse, status_code=status.HTTP_201_CREATED)
def create_service(
    data: ServiceCreatePro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
        
    category = db.query(Category).filter(Category.id == data.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    service = Service(
        business_id=business.id,
        category_id=data.category_id,
        name=data.name,
        description=data.description,
        price_amount=data.price_amount,
        duration_minutes=data.duration_minutes,
        is_active=True
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    
    setattr(service, 'category_name', category.name)
    return service

@router.get("/services", response_model=List[ServiceProResponse])
def get_services(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    services = db.query(Service).filter(
        Service.business_id == business.id, 
        Service.is_active == True
    ).all()
    
    for svc in services:
        setattr(svc, 'category_name', svc.category.name if svc.category else None)
        
    return services

@router.put("/services/{service_id}", response_model=ServiceProResponse)
def update_service(
    service_id: UUID,
    data: ServiceUpdatePro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    service = db.query(Service).filter(Service.id == service_id, Service.business_id == business.id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
        
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(service, field, value)
        
    db.commit()
    db.refresh(service)
    
    setattr(service, 'category_name', service.category.name if service.category else None)
    return service

@router.delete("/services/{service_id}", status_code=200)
def delete_service(
    service_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    service = db.query(Service).filter(Service.id == service_id, Service.business_id == business.id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
        
    # Soft delete
    service.is_active = False
    db.commit()
    return {"status": "deleted"}

# ==========================================
# 3. Fees (Home Service)
# ==========================================

@router.post("/home-service/fees", response_model=List[FeeResponsePro])
def set_home_service_fees(
    data: HomeServiceFeesBatchPro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
        
    for fee_in in data.fees:
        existing = db.query(BusinessCommuneFee).filter(
            BusinessCommuneFee.business_id == business.id,
            BusinessCommuneFee.commune_id == fee_in.commune_id
        ).first()
        
        if existing:
            existing.travel_fee_amount = fee_in.travel_fee_amount
            existing.is_served = fee_in.is_served
        else:
            new_fee = BusinessCommuneFee(
                business_id=business.id,
                commune_id=fee_in.commune_id,
                travel_fee_amount=fee_in.travel_fee_amount,
                is_served=fee_in.is_served
            )
            db.add(new_fee)
            
    db.commit()
    
    # Return updated list
    return get_home_service_fees(db=db, current_user=current_user)

@router.get("/home-service/fees", response_model=List[FeeResponsePro])
def get_home_service_fees(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    fees = db.query(BusinessCommuneFee).filter(BusinessCommuneFee.business_id == business.id).all()
    
    for fee in fees:
        setattr(fee, 'commune_name', fee.commune.name if fee.commune else None)
        
    return fees


# ==========================================
# 4. Business Hours
# ==========================================

@router.post("/business-hours", response_model=List[HourResponsePro])
def set_business_hours(
    data: BusinessHoursBatchPro,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
        
    for hour_in in data.hours:
        existing = db.query(BusinessHour).filter(
            BusinessHour.business_id == business.id,
            BusinessHour.day_of_week == hour_in.day_of_week
        ).first()
        
        if existing:
            existing.start_time = hour_in.start_time
            existing.end_time = hour_in.end_time
            existing.is_closed = hour_in.is_closed
        else:
            new_hour = BusinessHour(
                business_id=business.id,
                day_of_week=hour_in.day_of_week,
                start_time=hour_in.start_time,
                end_time=hour_in.end_time,
                is_closed=hour_in.is_closed
            )
            db.add(new_hour)
            
    db.commit()
    return get_business_hours(db=db, current_user=current_user)

@router.get("/business-hours", response_model=List[HourResponsePro])
def get_business_hours(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    return db.query(BusinessHour).filter(BusinessHour.business_id == business.id).order_by(BusinessHour.day_of_week).all()


# ==========================================
# 5. Bookings
# ==========================================

@router.get("/bookings", response_model=List[BookingProResponse])
def get_pro_bookings(
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)
    
    query = db.query(Booking).filter(Booking.business_id == business.id)
    
    if status:
        query = query.filter(Booking.status == status)
    if date_from:
        query = query.filter(Booking.start_at >= date_from)
    if date_to:
        query = query.filter(Booking.start_at <= date_to)
        
    query = query.order_by(desc(Booking.start_at))
    bookings = query.offset((page - 1) * limit).limit(limit).all()
    
    for b in bookings:
        client_name = None
        if b.client:
            if b.client.first_name and b.client.last_name:
                client_name = f"{b.client.first_name} {b.client.last_name}"
            elif b.client.first_name:
                client_name = b.client.first_name
                
        setattr(b, 'client_name', client_name)
        setattr(b, 'service_name', b.service.name if b.service else None)
        setattr(b, 'commune_name', b.commune.name if b.commune else None)
        
    return bookings

@router.post("/bookings/{booking_id}/cancel", response_model=BookingProResponse)
def cancel_booking_pro(
    booking_id: UUID,
    data: BookingCancelPro,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    business = get_pro_business(db, current_user.id)

    booking = db.query(Booking).filter(Booking.id == booking_id, Booking.business_id == business.id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.status != "CONFIRMED":
        raise HTTPException(status_code=400, detail="Only CONFIRMED bookings can be cancelled")

    booking.status = "CANCELLED_BY_PRO"
    booking.cancellation_reason = data.reason
    db.commit()
    db.refresh(booking)

    client_name = None
    if booking.client:
        if booking.client.first_name and booking.client.last_name:
            client_name = f"{booking.client.first_name} {booking.client.last_name}"
        elif booking.client.first_name:
            client_name = booking.client.first_name
    setattr(booking, 'client_name', client_name)
    setattr(booking, 'service_name', booking.service.name if booking.service else None)
    setattr(booking, 'commune_name', booking.commune.name if booking.commune else None)

    # --- Email: notify client the pro cancelled ---
    if booking.client and booking.client.email:
        queue_email(background_tasks, booking.client.email, "Votre rendez-vous a été annulé", "booking_cancelled_by_pro.html", {
            "client_name": client_name or "Client",
            "business_name": business.name,
            "service_name": booking.service.name if booking.service else "",
            "date": booking.start_at.strftime("%A %d %B %Y"),
            "time": booking.start_at.strftime("%H:%M"),
            "reason": data.reason,
        })

    return booking


@router.post("/bookings/{booking_id}/done", response_model=BookingProResponse)
def mark_booking_done(
    booking_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_pro)
) -> Any:
    """Mark a CONFIRMED booking as DONE (only after end_at has passed)."""
    from datetime import timezone
    business = get_pro_business(db, current_user.id)

    booking = db.query(Booking).filter(Booking.id == booking_id, Booking.business_id == business.id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "CONFIRMED":
        raise HTTPException(status_code=400, detail="Only CONFIRMED bookings can be marked as done")

    now = datetime.now(timezone.utc)
    end_at = booking.end_at if booking.end_at.tzinfo else booking.end_at.replace(tzinfo=timezone.utc)
    if now < end_at:
        raise HTTPException(status_code=400, detail="Booking has not ended yet")

    booking.status = "DONE"
    db.commit()
    db.refresh(booking)

    client_name = None
    if booking.client:
        client_name = f"{booking.client.first_name or ''} {booking.client.last_name or ''}".strip() or None
    setattr(booking, 'client_name', client_name)
    setattr(booking, 'service_name', booking.service.name if booking.service else None)
    setattr(booking, 'commune_name', booking.commune.name if booking.commune else None)
    return booking
