import uuid
from sqlalchemy import Column, Integer, Text, TIMESTAMP, ForeignKey, UniqueConstraint, CheckConstraint, Index
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.db.session import Base


class Review(Base):
    __tablename__ = "reviews"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    booking_id     = Column(UUID(as_uuid=True), ForeignKey("bookings.id"), nullable=False, unique=True)
    client_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"),    nullable=False)
    business_id    = Column(UUID(as_uuid=True), ForeignKey("businesses.id"), nullable=False, index=True)
    rating         = Column(Integer, nullable=False)   # 1–5 étoiles
    comment        = Column(Text, nullable=True)
    created_at     = Column(TIMESTAMP(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("booking_id", name="uq_review_booking"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="check_review_rating"),
        Index("idx_review_business", "business_id"),
        Index("idx_review_client",   "client_user_id"),
    )

    # Relationships
    booking  = relationship("Booking", backref="review")
    client   = relationship("User",    backref="reviews_given")
    business = relationship("Business", backref="reviews")
