from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, TIMESTAMP, ForeignKey, UniqueConstraint, CheckConstraint, Index
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.session import Base
from sqlalchemy.sql import func

class Booking(Base):
    __tablename__ = "bookings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    business_id = Column(UUID(as_uuid=True), ForeignKey("businesses.id"), nullable=False, index=True)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id"), nullable=False)
    booking_type = Column(String(20), nullable=False) # SALON, DOMICILE
    commune_id = Column(Integer, ForeignKey("communes.id"))
    start_at = Column(TIMESTAMP(timezone=True), nullable=False, index=True)
    end_at = Column(TIMESTAMP(timezone=True), nullable=False)
    service_price_amount = Column(Integer, nullable=False)
    travel_fee_amount = Column(Integer, nullable=False, default=0)
    total_price_amount = Column(Integer, nullable=False)
    status = Column(String(30), nullable=False, default="CONFIRMED", index=True) # CONFIRMED, CANCELLED_BY_CLIENT, CANCELLED_BY_PRO, DONE
    cancellation_reason = Column(Text)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        Index('idx_bookings_dates', 'business_id', 'start_at', 'end_at'),
        CheckConstraint("booking_type IN ('SALON', 'DOMICILE')", name='check_booking_type'),
        CheckConstraint("status IN ('CONFIRMED', 'CANCELLED_BY_CLIENT', 'CANCELLED_BY_PRO', 'DONE')", name='check_booking_status'),
    )

    # Relationships
    client = relationship("User", back_populates="bookings")
    business = relationship("Business", back_populates="bookings")
    service = relationship("Service", back_populates="bookings")
    commune = relationship("Commune")
