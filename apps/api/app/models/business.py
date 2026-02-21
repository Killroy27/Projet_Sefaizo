from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, TIMESTAMP, ForeignKey, Time, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.session import Base
from sqlalchemy.sql import func

class Business(Base):
    __tablename__ = "businesses"
    __table_args__ = (CheckConstraint("status IN ('ACTIVE', 'SUSPENDED', 'PENDING')", name='check_business_status'),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    primary_commune_id = Column(Integer, ForeignKey("communes.id"), index=True)
    address_text = Column(Text)
    phone = Column(String(50))
    cover_image_url = Column(Text)
    avatar_url = Column(Text)
    is_salon = Column(Boolean, default=True)
    is_home_service = Column(Boolean, default=False)
    status = Column(String(20), default="ACTIVE", index=True) # ACTIVE, SUSPENDED, PENDING
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    owner = relationship("User", back_populates="businesses")
    primary_commune = relationship("Commune", back_populates="businesses")
    services = relationship("Service", back_populates="business", cascade="all, delete-orphan")
    commune_fees = relationship("BusinessCommuneFee", back_populates="business", cascade="all, delete-orphan")
    business_hours = relationship("BusinessHour", back_populates="business", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="business")


class BusinessCommuneFee(Base):
    __tablename__ = "business_commune_fees"

    id = Column(Integer, primary_key=True)
    business_id = Column(UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    commune_id = Column(Integer, ForeignKey("communes.id"), nullable=False, index=True)
    travel_fee_amount = Column(Integer, nullable=False, default=0) # >= 0
    is_served = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint('business_id', 'commune_id', name='uix_business_commune'),
    )

    # Relationships
    business = relationship("Business", back_populates="commune_fees")
    commune = relationship("Commune")


class BusinessHour(Base):
    __tablename__ = "business_hours"

    id = Column(Integer, primary_key=True)
    business_id = Column(UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    day_of_week = Column(Integer, nullable=False) # 0-6
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    is_closed = Column(Boolean, default=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint('business_id', 'day_of_week', name='uix_business_day'),
    )

    # Relationships
    business = relationship("Business", back_populates="business_hours")
