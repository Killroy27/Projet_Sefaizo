"""
app/api/routes/admin.py

Admin panel endpoints.
All routes require user.role == "ADMIN" (enforced by require_admin dependency).
"""
import logging
from uuid import UUID
from typing import Any, List, Optional
from datetime import datetime, timezone


from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_

from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.service import Service
from app.models.booking import Booking
from app.models.commune import Commune
from app.core.email import send_email

logger = logging.getLogger(__name__)
router = APIRouter()


# ─── Auth guard ──────────────────────────────────────────────────────
def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required.")
    return current_user


# ─── 1. GET /admin/stats ─────────────────────────────────────────────
@router.get("/stats")
def get_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """Global platform statistics."""
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    # Users by role
    users_by_role = dict(
        db.query(User.role, func.count(User.id))
        .group_by(User.role)
        .all()
    )
    total_users = sum(users_by_role.values())

    # Businesses by status
    businesses_by_status = dict(
        db.query(Business.status, func.count(Business.id))
        .group_by(Business.status)
        .all()
    )
    total_businesses = sum(businesses_by_status.values())

    # Bookings this month by status
    bookings_this_month = (
        db.query(Booking.status, func.count(Booking.id))
        .filter(Booking.start_at >= month_start)
        .group_by(Booking.status)
        .all()
    )
    bookings_by_status = {row[0]: row[1] for row in bookings_this_month}
    total_bookings_month = sum(bookings_by_status.values())

    # Revenue this month (CONFIRMED + DONE)
    revenue_result = (
        db.query(func.coalesce(func.sum(Booking.total_price_amount), 0))
        .filter(
            Booking.start_at >= month_start,
            Booking.status.in_(["CONFIRMED", "DONE"]),
        )
        .scalar()
    )

    return {
        "users": {
            "total": total_users,
            "by_role": users_by_role,
        },
        "businesses": {
            "total": total_businesses,
            "by_status": businesses_by_status,
        },
        "bookings_this_month": {
            "total": total_bookings_month,
            "by_status": bookings_by_status,
        },
        "revenue_this_month_fcfa": int(revenue_result),
    }


# ─── 2. GET /admin/businesses ─────────────────────────────────────────
@router.get("/businesses")
def list_businesses(
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """List all businesses with owner info."""
    query = db.query(Business)

    if status:
        query = query.filter(Business.status == status)
    if search:
        query = query.filter(Business.name.ilike(f"%{search}%"))

    total = query.count()
    businesses = (
        query.order_by(Business.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    results = []
    for b in businesses:
        services_count = (
            db.query(func.count(Service.id))
            .filter(Service.business_id == b.id, Service.is_active == True)
            .scalar()
        )
        bookings_count = (
            db.query(func.count(Booking.id))
            .filter(Booking.business_id == b.id)
            .scalar()
        )
        results.append({
            "id": str(b.id),
            "name": b.name,
            "owner_email": b.owner.email if b.owner else None,
            "owner_name": f"{b.owner.first_name or ''} {b.owner.last_name or ''}".strip() if b.owner else None,
            "commune": b.primary_commune.name if b.primary_commune else None,
            "status": b.status,
            "services_count": services_count,
            "bookings_count": bookings_count,
            "created_at": b.created_at.isoformat() if b.created_at else None,
        })

    return {"total": total, "page": page, "limit": limit, "items": results}


# ─── 3. PATCH /admin/businesses/{id}/suspend ──────────────────────────
@router.patch("/businesses/{business_id}/suspend")
def suspend_business(
    business_id: UUID,
    reason: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """Suspend a business and notify the owner by email."""
    business = db.query(Business).filter(Business.id == business_id).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    business.status = "SUSPENDED"
    db.commit()

    # Notify the pro owner
    if business.owner and business.owner.email:
        try:
            send_email(
                to=business.owner.email,
                subject="Votre établissement a été suspendu — SEFAIZO",
                template="business_suspended.html",
                context={
                    "pro_name": business.owner.first_name or "Professionnel",
                    "business_name": business.name,
                    "reason": reason,
                },
            )
        except Exception as exc:
            logger.error(f"[ADMIN] Email notification failed for suspend: {exc}")

    return {"id": str(business_id), "status": "SUSPENDED", "reason": reason}


# ─── 4. PATCH /admin/businesses/{id}/activate ─────────────────────────
@router.patch("/businesses/{business_id}/activate")
def activate_business(
    business_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """Reactivate a suspended business."""
    business = db.query(Business).filter(Business.id == business_id).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    business.status = "ACTIVE"
    db.commit()

    return {"id": str(business_id), "status": "ACTIVE"}


# ─── 5. GET /admin/bookings ───────────────────────────────────────────
@router.get("/bookings")
def list_bookings(
    status: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    business_id: Optional[UUID] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """List all bookings across the platform."""
    query = db.query(Booking)

    if status:
        query = query.filter(Booking.status == status)
    if date_from:
        query = query.filter(Booking.start_at >= date_from)
    if date_to:
        query = query.filter(Booking.start_at <= date_to)
    if business_id:
        query = query.filter(Booking.business_id == business_id)

    total = query.count()
    bookings = (
        query.order_by(Booking.start_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    results = []
    for b in bookings:
        client = b.client
        client_name = None
        if client:
            client_name = f"{client.first_name or ''} {client.last_name or ''}".strip() or client.email
        results.append({
            "id": str(b.id),
            "client_name": client_name,
            "client_email": client.email if client else None,
            "business_name": b.business.name if b.business else None,
            "service_name": b.service.name if b.service else None,
            "date": b.start_at.isoformat() if b.start_at else None,
            "booking_type": b.booking_type,
            "status": b.status,
            "total_price_amount": b.total_price_amount,
        })

    return {"total": total, "page": page, "limit": limit, "items": results}


# ─── 6. GET /admin/users ─────────────────────────────────────────────
@router.get("/users")
def list_users(
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Any:
    """List all users with optional role filter and email search."""
    query = db.query(User)

    if role:
        query = query.filter(User.role == role)
    if search:
        query = query.filter(
            or_(
                User.email.ilike(f"%{search}%"),
                User.first_name.ilike(f"%{search}%"),
                User.last_name.ilike(f"%{search}%"),
            )
        )

    total = query.count()
    users = (
        query.order_by(User.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "items": [
            {
                "id": str(u.id),
                "email": u.email,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "role": u.role,
                "phone": u.phone,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
    }
