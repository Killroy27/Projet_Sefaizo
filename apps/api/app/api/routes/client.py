from typing import Any, List, Optional
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Body, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.email import queue_email

from app.api import deps
from app.db.session import get_db
from app.models.booking import Booking
from app.models.business import Business, BusinessCommuneFee
from app.models.service import Service
from app.models.user import User
from app.models.commune import Commune
from app.schemas.booking import BookingCreate, BookingResponse, BookingType, BookingCancel

router = APIRouter()

@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(
    *,
    db: Session = Depends(get_db),
    booking_in: BookingCreate,
    current_user: User = Depends(deps.get_current_active_user),
    background_tasks: BackgroundTasks
) -> Any:
    """
    Create a new booking.
    Calculates travel fees for DOMICILE.
    """
    # 1. Get Service
    service = db.query(Service).filter(Service.id == booking_in.service_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # 2. Get Business (Validation)
    if service.business_id != booking_in.business_id:
        raise HTTPException(status_code=400, detail="Service does not belong to this business")
        
    business = db.query(Business).filter(Business.id == booking_in.business_id).first()
    if not business:
         raise HTTPException(status_code=404, detail="Business not found")

    # 3. Calculate Fees
    service_price = service.price_amount
    travel_fee = 0
    commune_name = None
    
    if booking_in.booking_type == BookingType.DOMICILE:
        if not business.is_home_service:
            raise HTTPException(status_code=400, detail="Business does not provide home service")
            
        # Get fee for commune
        fee_obj = db.query(BusinessCommuneFee).filter(
            BusinessCommuneFee.business_id == booking_in.business_id,
            BusinessCommuneFee.commune_id == booking_in.commune_id,
            BusinessCommuneFee.is_served == True
        ).first() # Sync execution
        
        if not fee_obj:
            raise HTTPException(status_code=400, detail="Commune not served by this business")
            
        travel_fee = fee_obj.travel_fee_amount
        commune_name = fee_obj.commune.name
    
    total_price = service_price + travel_fee
    
    # 4. Check Availability (Basic Race Condition check)
    # Assume 1 pro per business for MVP? Or just overlap check on business level?
    # Spec says "Validation créneau disponible (race condition)".
    # For MVP, let's just check if overlapping booking exists for same business? 
    # Or assume infinite capacity if Salon? No, probably limited.
    # Spec 7.2 implies slots based on business hours. So we should check overlap.
    
    duration = timedelta(minutes=service.duration_minutes)
    end_at = booking_in.start_at + duration
    
    # Ensure start_at is aware UTC
    if booking_in.start_at.tzinfo is None:
         # simple fallback if data comes naive
         start_at = booking_in.start_at.replace(tzinfo=timezone.utc)
         end_at = start_at + duration
    else:
         start_at = booking_in.start_at
    
    # Overlap Check
    overlap = db.query(Booking).filter(
        Booking.business_id == booking_in.business_id,
        Booking.status == 'CONFIRMED',
        Booking.end_at > start_at,
        Booking.start_at < end_at
    ).first()
    
    if overlap:
        raise HTTPException(status_code=409, detail="Formatted slot is no longer available")

    # 5. Create Booking
    booking = Booking(
        client_user_id=current_user.id,
        business_id=booking_in.business_id,
        service_id=booking_in.service_id,
        booking_type=booking_in.booking_type,
        commune_id=booking_in.commune_id,
        start_at=start_at,
        end_at=end_at,
        service_price_amount=service_price,
        travel_fee_amount=travel_fee,
        total_price_amount=total_price,
        status="CONFIRMED"
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    
    response = BookingResponse(
        id=booking.id,
        business_name=business.name,
        service_name=service.name,
        booking_type=booking.booking_type,
        commune_name=commune_name,
        start_at=booking.start_at,
        end_at=booking.end_at,
        service_price_amount=service_price,
        travel_fee_amount=travel_fee,
        total_price_amount=total_price,
        status=booking.status,
        can_cancel=True
    )

    # --- Email: client confirmation + pro notification ---
    date_str = booking.start_at.strftime("%A %d %B %Y")
    time_str = booking.start_at.strftime("%H:%M")
    client_name = f"{current_user.first_name} {current_user.last_name}"
    email_ctx = {
        "client_name": client_name,
        "business_name": business.name,
        "service_name": service.name,
        "date": date_str,
        "time": time_str,
        "booking_type": booking.booking_type,
        "commune_name": commune_name,
        "travel_fee": travel_fee,
        "total_price": total_price,
    }
    queue_email(background_tasks, current_user.email, "Votre rendez-vous est confirmé — SEFAIZO", "booking_confirmation.html", email_ctx)

    # Notify Pro (business owner)
    pro_owner = db.query(User).filter(User.id == business.owner_user_id).first()
    if pro_owner:
        queue_email(background_tasks, pro_owner.email, f"Nouveau RDV — {service.name}", "booking_notification_pro.html", {
            "client_name": client_name,
            "service_name": service.name,
            "date": date_str,
            "time": time_str,
            "booking_type": booking.booking_type,
            "commune_name": commune_name,
            "total_price": total_price,
        })

    return response

@router.get("/bookings", response_model=List[BookingResponse])
def read_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    skip: int = 0,
    limit: int = 100
) -> Any:
    """
    Get current user bookings.
    """
    bookings = db.query(Booking).filter(
        Booking.client_user_id == current_user.id
    ).order_by(Booking.start_at.desc()).offset(skip).limit(limit).all()
    
    res = []
    now = datetime.now(timezone.utc)
    
    for b in bookings:
        can_cancel = (b.start_at - now) >= timedelta(hours=24)
        
        # We need eager loaded names. For MVP, query or lazy load?
        # Lazy load works in sync session if attached? Yes.
        # But we need to be careful about N+1.
        # Ideally query with options(selectinload...). 
        # For now let's trust lazy loading or better, do a join.
        # Actually Pydantic BookingResponse expects strings.
        # Fetching them:
        b_name = b.business.name
        s_name = b.service.name
        c_name = b.commune.name if b.commune else None
        
        res.append(BookingResponse(
            id=b.id,
            business_name=b_name,
            service_name=s_name,
            booking_type=b.booking_type,
            commune_name=c_name,
            start_at=b.start_at,
            end_at=b.end_at,
            service_price_amount=b.service_price_amount,
            travel_fee_amount=b.travel_fee_amount,
            total_price_amount=b.total_price_amount,
            status=b.status,
            can_cancel=can_cancel
        ))
    return res

@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: UUID,
    cancel_in: BookingCancel,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Cancel a booking.
    Rule: Must be at least 24h before start_at.
    """
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.client_user_id == current_user.id
    ).first()
    
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    now = datetime.now(timezone.utc)
    
    if (booking.start_at - now) < timedelta(hours=24):
        raise HTTPException(status_code=400, detail="Cannot cancel less than 24 hours before appointment")
        
    booking.status = "CANCELLED_BY_CLIENT"
    booking.cancellation_reason = cancel_in.reason
    db.commit()
    db.refresh(booking)
    
    response = BookingResponse(
        id=booking.id,
        business_name=booking.business.name,
        service_name=booking.service.name,
        booking_type=booking.booking_type,
        commune_name=booking.commune.name if booking.commune else None,
        start_at=booking.start_at,
        end_at=booking.end_at,
        service_price_amount=booking.service_price_amount,
        travel_fee_amount=booking.travel_fee_amount,
        total_price_amount=booking.total_price_amount,
        status=booking.status,
        can_cancel=False
    )

    # --- Email: notify Pro that client cancelled ---
    pro_owner = db.query(User).filter(User.id == booking.business.owner_user_id).first()
    if pro_owner:
        queue_email(background_tasks, pro_owner.email, "RDV annulé par le client", "booking_cancelled_by_client.html", {
            "client_name": f"{current_user.first_name} {current_user.last_name}",
            "service_name": booking.service.name,
            "date": booking.start_at.strftime("%A %d %B %Y"),
            "time": booking.start_at.strftime("%H:%M"),
            "reason": cancel_in.reason,
        })

    return response
