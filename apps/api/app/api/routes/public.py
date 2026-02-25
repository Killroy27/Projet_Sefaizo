from typing import Any, List, Optional
from uuid import UUID
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, or_, and_, func

from app.api import deps
from app.db.session import get_db
from app.models.commune import Commune
from app.models.service import Category, Service
from app.models.business import Business, BusinessCommuneFee, BusinessHour
from app.models.booking import Booking
from app.models.review import Review
from app.models.user import User

from app.schemas.commune import Commune as CommuneSchema
from app.schemas.category import Category as CategorySchema
from app.schemas.business import BusinessCard, BusinessDetail
from app.schemas.service import Service as ServiceSchema
from app.schemas.availability import AvailabilityResponse, TimeSlot
from app.schemas.review import ReviewResponse, BusinessRatingSummary

router = APIRouter()


# ─── Helper ────────────────────────────────────────────────────────────────────

def _rating_summary(db: Session, business_id) -> tuple[Optional[float], int]:
    """Return (avg_rating, review_count) for a business."""
    row = db.query(
        func.avg(Review.rating).label("avg"),
        func.count(Review.id).label("cnt"),
    ).filter(Review.business_id == business_id).one()
    avg = round(float(row.avg), 1) if row.avg is not None else None
    return avg, row.cnt or 0


# ═══════════════════════════════════════════════════════════════
# Public lookup tables
# ═══════════════════════════════════════════════════════════════

@router.get("/communes", response_model=List[CommuneSchema])
def read_communes(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
) -> Any:
    return db.query(Commune).offset(skip).limit(limit).all()


@router.get("/categories", response_model=List[CategorySchema])
def read_categories(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
) -> Any:
    return db.query(Category).offset(skip).limit(limit).all()


# ═══════════════════════════════════════════════════════════════
# Search
# ═══════════════════════════════════════════════════════════════

@router.get("/search", response_model=dict)
def search_businesses(
    *,
    db: Session = Depends(get_db),
    commune_id: Optional[int] = None,
    category_id: Optional[int] = None,
    mode: Optional[str] = None,       # SALON | DOMICILE
    sort_by: Optional[str] = None,    # "rating"
    page: int = 1,
    limit: int = 20
) -> Any:
    """Search businesses by commune, category, mode. Optional sort_by=rating."""
    offset = (page - 1) * limit

    query = select(Business).where(Business.status == "ACTIVE")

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
            query = query.outerjoin(BusinessCommuneFee).where(
                or_(
                    salon_condition,
                    and_(
                        Business.is_home_service == True,
                        BusinessCommuneFee.commune_id == commune_id,
                        BusinessCommuneFee.is_served == True
                    )
                )
            ).distinct()
    else:
        if mode == 'SALON':
            query = query.where(Business.is_salon == True)
        elif mode == 'DOMICILE':
            query = query.where(Business.is_home_service == True)

    if category_id:
        query = query.join(Service).where(
            Service.category_id == category_id,
            Service.is_active == True
        ).distinct()

    query = query.options(selectinload(Business.primary_commune))

    result = db.execute(query)
    businesses = result.scalars().all()

    # Fetch rating summaries in one pass
    if businesses:
        biz_ids = [b.id for b in businesses]
        rating_rows = db.query(
            Review.business_id,
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("cnt"),
        ).filter(Review.business_id.in_(biz_ids)).group_by(Review.business_id).all()
        rating_map = {r.business_id: (round(float(r.avg), 1), r.cnt) for r in rating_rows}
    else:
        rating_map = {}

    data = []
    for biz in businesses:
        avg_r, cnt_r = rating_map.get(biz.id, (None, 0))
        data.append({
            "id": biz.id,
            "name": biz.name,
            "primary_commune": biz.primary_commune.name if biz.primary_commune else "Unknown",
            "is_salon": biz.is_salon,
            "is_home_service": biz.is_home_service,
            "avatar_url": biz.avatar_url,
            "starting_price": 0,
            "average_rating": avg_r,
            "review_count": cnt_r,
        })

    # Optional sort by rating
    if sort_by == "rating":
        data.sort(key=lambda x: x["average_rating"] or 0, reverse=True)

    # Paginate after sorting
    paginated = data[offset: offset + limit]

    return {
        "data": paginated,
        "total": len(data),
        "page": page,
        "pages": max(1, -(-len(data) // limit)),  # ceiling division
    }


# ═══════════════════════════════════════════════════════════════
# Business detail
# ═══════════════════════════════════════════════════════════════

@router.get("/businesses/{id}", response_model=BusinessDetail)
def read_business(
    id: UUID,
    db: Session = Depends(get_db)
) -> Any:
    """Get business details including rating summary."""
    query = select(Business).where(Business.id == id).options(
        selectinload(Business.primary_commune),
        selectinload(Business.commune_fees).selectinload(BusinessCommuneFee.commune)
    )
    business = db.execute(query).scalar_one_or_none()

    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    served_communes = [
        {
            "commune_id": fee.commune_id,
            "commune_name": fee.commune.name,
            "travel_fee": fee.travel_fee_amount
        }
        for fee in (business.commune_fees or [])
        if fee.is_served
    ]

    avg_r, cnt_r = _rating_summary(db, business.id)

    return BusinessDetail(
        id=business.id,
        name=business.name,
        description=business.description,
        primary_commune=business.primary_commune.name if business.primary_commune else "Unknown",
        address_text=business.address_text,
        phone=business.phone,
        cover_image_url=business.cover_image_url,
        avatar_url=business.avatar_url,
        is_salon=business.is_salon,
        is_home_service=business.is_home_service,
        served_communes=served_communes,
        average_rating=avg_r,
        review_count=cnt_r,
    )


@router.get("/businesses/{id}/services", response_model=List[ServiceSchema])
def read_business_services(
    id: UUID,
    db: Session = Depends(get_db)
) -> Any:
    """Get business services."""
    query = select(Service).where(
        Service.business_id == id,
        Service.is_active == True
    ).options(selectinload(Service.category))

    services = db.execute(query).scalars().all()

    return [
        ServiceSchema(
            id=svc.id,
            name=svc.name,
            description=svc.description,
            price_amount=svc.price_amount,
            duration_minutes=svc.duration_minutes,
            category=svc.category.name if svc.category else "Unknown"
        )
        for svc in services
    ]


# ═══════════════════════════════════════════════════════════════
# Reviews — public
# ═══════════════════════════════════════════════════════════════

@router.get("/businesses/{business_id}/reviews", response_model=dict)
def list_business_reviews(
    business_id: UUID,
    db: Session = Depends(get_db),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
) -> Any:
    """List paginated reviews for a business, newest first."""
    offset = (page - 1) * limit

    total = db.query(func.count(Review.id)).filter(Review.business_id == business_id).scalar() or 0

    reviews = (
        db.query(Review)
        .filter(Review.business_id == business_id)
        .order_by(Review.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    def _client_name(r: Review) -> Optional[str]:
        if not r.client:
            return None
        fn = r.client.first_name or ""
        ln_initial = f" {r.client.last_name[0]}." if r.client.last_name else ""
        return f"{fn}{ln_initial}".strip() or None

    data = [
        ReviewResponse(
            id=r.id,
            booking_id=r.booking_id,
            client_name=_client_name(r),
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]

    return {
        "data": data,
        "total": total,
        "page": page,
        "pages": max(1, -(-total // limit)),
    }


@router.get("/businesses/{business_id}/rating", response_model=BusinessRatingSummary)
def get_business_rating(
    business_id: UUID,
    db: Session = Depends(get_db),
) -> Any:
    """Return average rating and review count for a business."""
    avg_r, cnt_r = _rating_summary(db, business_id)
    return BusinessRatingSummary(average_rating=avg_r, review_count=cnt_r)


# ═══════════════════════════════════════════════════════════════
# Availability
# ═══════════════════════════════════════════════════════════════

@router.get("/businesses/{business_id}/availability", response_model=AvailabilityResponse)
def read_availability(
    business_id: UUID,
    date: date = Query(..., description="Date formatted as YYYY-MM-DD"),
    service_id: UUID = Query(..., description="Service ID to check availability for"),
    db: Session = Depends(get_db)
) -> Any:
    """Get availability slots for a specific business, service and day."""
    service = db.query(Service).filter(Service.id == service_id, Service.business_id == business_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    duration_min = service.duration_minutes
    weekday = date.weekday()

    hours = db.query(BusinessHour).filter(
        BusinessHour.business_id == business_id,
        BusinessHour.day_of_week == weekday,
        BusinessHour.is_closed == False
    ).first()

    if not hours:
        return AvailabilityResponse(date=date, service_id=service_id, slots=[])

    start_dt = datetime.combine(date, hours.start_time).replace(tzinfo=timezone.utc)
    end_dt   = datetime.combine(date, hours.end_time).replace(tzinfo=timezone.utc)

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
        is_available = all(
            not (current_time < b.end_at and slot_end > b.start_at)
            for b in bookings
        )
        slots.append(TimeSlot(
            start=current_time.strftime("%H:%M"),
            end=slot_end.strftime("%H:%M"),
            available=is_available
        ))
        current_time += timedelta(minutes=15)

    return AvailabilityResponse(date=date, service_id=service_id, slots=slots)
