from datetime import datetime, timezone, timedelta
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class DonorEmergencyAlert(Base):
    __tablename__ = "donor_emergency_alerts"

    id = Column(Integer, primary_key=True, index=True)
    request_code = Column(String(50), nullable=True) # Linked to emergency request code if any
    blood_group = Column(String(10), nullable=False)
    component = Column(String(30), default="RBC", nullable=False)
    urgency = Column(String(20), default="Critical", nullable=False)
    units_needed = Column(Integer, default=2, nullable=False)
    facility_name = Column(String(120), nullable=False)
    facility_city = Column(String(60), default="Metro City", nullable=False)
    distance_km = Column(Float, default=3.5, nullable=False)
    message = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    expires_at = Column(DateTime, default=lambda: datetime.now(timezone.utc) + timedelta(hours=6), nullable=False)

    responses = relationship("DonorAlertResponse", back_populates="alert", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "request_code": self.request_code,
            "blood_group": self.blood_group,
            "component": self.component,
            "urgency": self.urgency,
            "units_needed": self.units_needed,
            "facility_name": self.facility_name,
            "facility_city": self.facility_city,
            "distance_km": self.distance_km,
            "message": self.message,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
            "response_count": len(self.responses) if self.responses else 0
        }

class DonorAlertResponse(Base):
    __tablename__ = "donor_alert_responses"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("donor_emergency_alerts.id"), nullable=False)
    donor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    response_status = Column(String(30), nullable=False) # "Accepted", "Declined"
    eta_minutes = Column(Integer, default=30, nullable=True)
    notes = Column(String(255), nullable=True)
    responded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    alert = relationship("DonorEmergencyAlert", back_populates="responses")
    donor = relationship("User", foreign_keys=[donor_id])

    def to_dict(self):
        return {
            "id": self.id,
            "alert_id": self.alert_id,
            "donor_id": self.donor_id,
            "donor_name": self.donor.full_name if self.donor else "Volunteer Donor",
            "donor_phone": self.donor.phone if self.donor else None,
            "response_status": self.response_status,
            "eta_minutes": self.eta_minutes,
            "notes": self.notes,
            "responded_at": self.responded_at.isoformat() if self.responded_at else None
        }
