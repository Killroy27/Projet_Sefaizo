import uuid
from sqlalchemy import Column, TIMESTAMP, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.db.session import Base


class Favorite(Base):
    __tablename__ = "favorites"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"),      nullable=False, index=True)
    business_id    = Column(UUID(as_uuid=True), ForeignKey("businesses.id"), nullable=False)
    created_at     = Column(TIMESTAMP(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("client_user_id", "business_id", name="uq_favorite"),
    )

    # Relationships
    client   = relationship("User",     backref="favorites")
    business = relationship("Business", backref="favorited_by")
