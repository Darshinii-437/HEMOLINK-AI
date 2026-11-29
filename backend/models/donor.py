from datetime import date, datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Date, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from backend.database.database import Base

class DonorProfile(Base):
    __tablename__ = "donor_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    blood_group = Column(String(10), nullable=False)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(20), nullable=True)
    weight_kg = Column(Float, nullable=True)
    last_donation_date = Column(Date, nullable=True)
    is_available = Column(Boolean, default=True)
    preferred_radius_km = Column(Integer, default=25)
    notify_email = Column(Boolean, default=True)
    notify_sms = Column(Boolean, default=True)
    notify_emergency = Column(Boolean, default=True)
    address = Column(String(255), nullable=True)
    city = Column(String(60), nullable=False, default="Metro City")
    state = Column(String(60), nullable=False, default="State Central")
    emergency_contact_name = Column(String(100), nullable=True)
    emergency_contact_phone = Column(String(30), nullable=True)
    total_donations = Column(Integer, default=0)
    volunteer_network_joined = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", backref="donor_profile")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "blood_group": self.blood_group,
            "date_of_birth": self.date_of_birth.isoformat() if self.date_of_birth else None,
            "gender": self.gender,
            "weight_kg": self.weight_kg,
            "last_donation_date": self.last_donation_date.isoformat() if self.last_donation_date else None,
            "is_available": self.is_available,
            "preferred_radius_km": self.preferred_radius_km,
            "notify_email": self.notify_email,
            "notify_sms": self.notify_sms,
            "notify_emergency": self.notify_emergency,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "emergency_contact_name": self.emergency_contact_name,
            "emergency_contact_phone": self.emergency_contact_phone,
            "total_donations": self.total_donations,
            "volunteer_network_joined": self.volunteer_network_joined,
            "user": self.user.to_dict() if self.user else None
        }
