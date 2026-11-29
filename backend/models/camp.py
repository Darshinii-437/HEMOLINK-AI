from datetime import date, datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Date, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class DonationCamp(Base):
    __tablename__ = "donation_camps"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    organizer_name = Column(String(150), nullable=False)
    venue_address = Column(String(255), nullable=False)
    city = Column(String(60), nullable=False, default="Metro City")
    state = Column(String(60), nullable=False, default="State Central")
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    time_schedule = Column(String(50), default="09:00 AM - 05:00 PM", nullable=False)
    contact_phone = Column(String(30), nullable=False)
    contact_email = Column(String(120), nullable=False)
    target_units = Column(Integer, default=100, nullable=False)
    registered_count = Column(Integer, default=0, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    registrations = relationship("CampRegistration", back_populates="camp", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "organizer_name": self.organizer_name,
            "venue_address": self.venue_address,
            "city": self.city,
            "state": self.state,
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "time_schedule": self.time_schedule,
            "contact_phone": self.contact_phone,
            "contact_email": self.contact_email,
            "target_units": self.target_units,
            "registered_count": self.registered_count,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "is_active": self.is_active,
            "description": self.description,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class CampRegistration(Base):
    __tablename__ = "camp_registrations"

    id = Column(Integer, primary_key=True, index=True)
    camp_id = Column(Integer, ForeignKey("donation_camps.id"), nullable=False)
    donor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    blood_group = Column(String(10), nullable=False)
    preferred_time = Column(String(30), default="10:00 AM", nullable=False)
    status = Column(String(30), default="Registered", nullable=False) # Registered, Attended, Cancelled
    registration_code = Column(String(50), unique=True, nullable=False)
    registered_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    camp = relationship("DonationCamp", back_populates="registrations")

    def to_dict(self):
        return {
            "id": self.id,
            "camp_id": self.camp_id,
            "camp_title": self.camp.title if self.camp else None,
            "donor_id": self.donor_id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "blood_group": self.blood_group,
            "preferred_time": self.preferred_time,
            "status": self.status,
            "registration_code": self.registration_code,
            "registered_at": self.registered_at.isoformat() if self.registered_at else None
        }
