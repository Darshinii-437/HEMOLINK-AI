from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime
from sqlalchemy.orm import relationship
from backend.database.database import Base

class Facility(Base):
    __tablename__ = "facilities"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    facility_type = Column(String(50), nullable=False, default="hospital") # "hospital" or "blood_bank"
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    contact_phone = Column(String(30), nullable=False)
    contact_email = Column(String(100), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_verified = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    inventories = relationship("Inventory", back_populates="facility", cascade="all, delete-orphan")
    requests_made = relationship("EmergencyRequest", foreign_keys="[EmergencyRequest.requesting_facility_id]", back_populates="requesting_facility")
    requests_matched = relationship("EmergencyRequest", foreign_keys="[EmergencyRequest.matched_facility_id]", back_populates="matched_facility")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "facility_type": self.facility_type,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "contact_phone": self.contact_phone,
            "contact_email": self.contact_email,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "is_verified": self.is_verified,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
