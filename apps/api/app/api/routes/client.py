from typing import Any, List, Optional
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.email import queue_email
from app.api import deps
from app.db.session import get_db
from app.models.booking import Booking
from app.models.business import Business, BusinessCommuneFee
from app.models.service import Service
from app.models.user import User
from app.models.review import Review
from app.models.favorite import Favorite
from app.schemas.booking import BookingCreate, BookingResponse, BookingType, BookingCancel
from app.schemas.review import ReviewCreate, ReviewResponse

router = APIRouter()


# ═══════════════════════════════════════════════════════════════
# Bookings
# ═══════════════════════════════════════════════════════════════

@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(
    *,
    db: Session = Depends(get_db),
    booking_in: BookingCreate,
    current_user: User = Depends(deps.get_current_active_user),
    background_tasks: BackgroundTasks
) -> Any:
    """Create a new booking. Calculates travel fees for DOMICILE."""
    service = db.query(Service).filter(Service.id == booking_in.service_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    if service.business_id != booking_in.business_id:
        raise HTTPException(status_code=400, detail="Service does not belong to this business")

    business = db.query(Business).filter(Business.id == booking_in.business_id).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    service_price = service.price_amount
    travel_fee = 0
    commune_name = None

    if booking_in.booking_type == BookingType.DOMICILE:
        if not business.is_home_service:
            raise HTTPException(status_code=400, detail="Business does not provide home service")

        fee_obj = db.query(BusinessCommuneFee).filter(
            BusinessCommuneFee.business_id == booking_in.business_id,
            BusinessCommuneFee.commune_id == booking_in.commune_id,
            BusinessCommuneFee.is_served == True
        ).first()

        if not fee_obj:
            raise HTTPException(status_code=400, detail="Commune not served by this business")

        travel_fee = fee_obj.travel_fee_amount
        commune_name = fee_obj.commune.name

    total_price = service_price + travel_fee

    duration = timedelta(minutes=service.duration_minutes)
    end_at = booking_in.start_at + duration

    if booking_in.start_at.tzinfo is None:
        start_at = booking_in.start_at.replace(tzinfo=timezone.utc)
        end_at = start_at + duration
    else:
        start_at = booking_in.start_at

    overlap = db.query(Booking).filter(
        Booking.business_id == booking_in.business_id,
        Booking.status == 'CONFIRMED',
        Booking.end_at > start_at,
        Booking.start_at < end_at
    ).first()

    if overlap:
        raise HTTPException(status_code=409, detail="Formatted slot is no longer available")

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
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
) -> Any:
    """Get current user bookings, optionally filtered by status."""
    query = db.query(Booking).filter(Booking.client_user_id == current_user.id)
    if status:
        query = query.filter(Booking.status == status)
    bookings = query.order_by(Booking.start_at.desc()).offset(skip).limit(limit).all()

    res = []
    now = datetime.now(timezone.utc)

    for b in bookings:
        can_cancel = b.status == "CONFIRMED" and (b.start_at - now) >= timedelta(hours=24)
        res.append(BookingResponse(
            id=b.id,
            business_name=b.business.name,
            service_name=b.service.name,
            booking_type=b.booking_type,
            commune_name=b.commune.name if b.commune else None,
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
    """Cancel a booking. Rule: Must be at least 24h before start_at."""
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


# ═══════════════════════════════════════════════════════════════
# Reviews
# ═══════════════════════════════════════════════════════════════

@router.post("/reviews", response_model=ReviewResponse, status_code=201)
def create_review(
    *,
    db: Session = Depends(get_db),
    review_in: ReviewCreate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Submit a review for a completed booking (status=DONE, owned by current user)."""
    booking = db.query(Booking).filter(
        Booking.id == review_in.booking_id,
        Booking.client_user_id == current_user.id,
    ).first()

    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "DONE":
        raise HTTPException(status_code=400, detail="You can only review completed bookings")

    existing = db.query(Review).filter(Review.booking_id == review_in.booking_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="You have already reviewed this booking")

    review = Review(
        booking_id=review_in.booking_id,
        client_user_id=current_user.id,
        business_id=booking.business_id,
        rating=review_in.rating,
        comment=review_in.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    ln_initial = f" {current_user.last_name[0]}." if current_user.last_name else ""
    client_name = f"{current_user.first_name or ''}{ln_initial}".strip()

    return ReviewResponse(
        id=review.id,
        booking_id=review.booking_id,
        client_name=client_name or None,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


@router.get("/reviews", response_model=List[ReviewResponse])
def list_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """List all reviews left by the current user, newest first."""
    reviews = db.query(Review).filter(
        Review.client_user_id == current_user.id
    ).order_by(Review.created_at.desc()).all()

    ln_initial = f" {current_user.last_name[0]}." if current_user.last_name else ""
    client_name = f"{current_user.first_name or ''}{ln_initial}".strip() or None

    return [
        ReviewResponse(
            id=r.id,
            booking_id=r.booking_id,
            client_name=client_name,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


# ═══════════════════════════════════════════════════════════════
# Favorites
# ═══════════════════════════════════════════════════════════════

@router.post("/favorites/{business_id}", status_code=200)
def toggle_favorite(
    business_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """
    Toggle favorite for a business.
    - If already favorited: removes it (returns {"favorited": false})
    - If not: creates it   (returns {"favorited": true})
    """
    existing = db.query(Favorite).filter(
        Favorite.client_user_id == current_user.id,
        Favorite.business_id == business_id,
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return {"favorited": False}

    # Verify business exists
    business = db.query(Business).filter(Business.id == business_id).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    fav = Favorite(client_user_id=current_user.id, business_id=business_id)
    db.add(fav)
    db.commit()
    return {"favorited": True}


@router.get("/favorites", response_model=List[dict])
def list_favorites(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Return all favorited businesses as BusinessCard objects (with rating)."""
    favorites = (
        db.query(Favorite)
        .filter(Favorite.client_user_id == current_user.id)
        .order_by(Favorite.created_at.desc())
        .all()
    )

    if not favorites:
        return []

    biz_ids = [f.business_id for f in favorites]

    # Batch fetch ratings
    rating_rows = db.query(
        Review.business_id,
        func.avg(Review.rating).label("avg"),
        func.count(Review.id).label("cnt"),
    ).filter(Review.business_id.in_(biz_ids)).group_by(Review.business_id).all()
    rating_map = {r.business_id: (round(float(r.avg), 1), r.cnt) for r in rating_rows}

    result = []
    for fav in favorites:
        biz = fav.business
        if not biz:
            continue
        avg_r, cnt_r = rating_map.get(biz.id, (None, 0))
        commune_name = biz.primary_commune.name if biz.primary_commune else "Unknown"
        result.append({
            "id": str(biz.id),
            "name": biz.name,
            "primary_commune": commune_name,
            "is_salon": biz.is_salon,
            "is_home_service": biz.is_home_service,
            "avatar_url": biz.avatar_url,
            "cover_image_url": biz.cover_image_url,
            "starting_price": None,
            "average_rating": avg_r,
            "review_count": cnt_r,
        })
    return result


# ═══════════════════════════════════════════════════════════════
# Notifications (dynamic, no DB storage)
# ═══════════════════════════════════════════════════════════════

@router.get("/notifications", response_model=List[dict])
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Return dynamic notifications derived from bookings.
    No DB table — generated on the fly.
    Types:
      - CONFIRMED  : booking confirmed in the last 24h
      - CANCELLED  : booking cancelled by pro in the last 24h
      - REMINDER   : upcoming booking in the next 24h
    """
    now = datetime.now(timezone.utc)
    since_24h = now - timedelta(hours=24)
    next_24h  = now + timedelta(hours=24)

    # --- 1. Bookings confirmed in last 24h ---
    confirmed = db.query(Booking).filter(
        Booking.client_user_id == current_user.id,
        Booking.status == "CONFIRMED",
        Booking.created_at >= since_24h,
    ).all()

    # --- 2. Bookings cancelled by pro in last 24h ---
    cancelled = db.query(Booking).filter(
        Booking.client_user_id == current_user.id,
        Booking.status == "CANCELLED_BY_PRO",
        Booking.updated_at >= since_24h if hasattr(Booking, "updated_at") else True,
    ).all()

    # --- 3. Upcoming bookings in the next 24h ---
    upcoming = db.query(Booking).filter(
        Booking.client_user_id == current_user.id,
        Booking.status == "CONFIRMED",
        Booking.start_at >= now,
        Booking.start_at <= next_24h,
    ).all()

    notifications = []

    for b in confirmed:
        notifications.append({
            "id": f"confirmed-{b.id}",
            "type": "CONFIRMED",
            "message": f"Votre réservation chez {b.business.name} a été confirmée.",
            "booking_id": str(b.id),
            "created_at": b.created_at.isoformat() if b.created_at else now.isoformat(),
            "read": False,
        })

    for b in cancelled:
        ref = b.updated_at if hasattr(b, "updated_at") and b.updated_at else b.created_at or now
        notifications.append({
            "id": f"cancelled-{b.id}",
            "type": "CANCELLED",
            "message": f"Votre réservation chez {b.business.name} a été annulée par le professionnel.",
            "booking_id": str(b.id),
            "created_at": ref.isoformat() if hasattr(ref, "isoformat") else now.isoformat(),
            "read": False,
        })

    for b in upcoming:
        from datetime import datetime as dt
        start_local = b.start_at.strftime("%Hh%M") if b.start_at else ""
        notifications.append({
            "id": f"reminder-{b.id}",
            "type": "REMINDER",
            "message": f"Rappel : vous avez un RDV chez {b.business.name} aujourd'hui à {start_local}.",
            "booking_id": str(b.id),
            "created_at": now.isoformat(),
            "read": False,
        })

    # Deduplicate (a confirmed booking in next 24h would appear twice)
    seen_booking_ids: set = set()
    unique = []
    for n in notifications:
        key = (n["type"], n["booking_id"])
        if key not in seen_booking_ids:
            seen_booking_ids.add(key)
            unique.append(n)

    # Sort newest first
    unique.sort(key=lambda x: x["created_at"], reverse=True)
    return unique
