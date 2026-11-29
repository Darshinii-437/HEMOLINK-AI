from datetime import date, datetime, timezone
from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class DonationAppointment(Base):
    __tablename__ = "donation_appointments"

    id = Column(Integer, primary_key=True, index=True)
    donor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    facility_id = Column(Integer, ForeignKey("facilities.id"), nullable=False)
    appointment_date = Column(Date, nullable=False)
    time_slot = Column(String(30), nullable=False) # e.g. "09:00 - 10:00 AM"
    component = Column(String(30), default="Whole Blood", nullable=False)
    status = Column(String(30), default="Scheduled", nullable=False) # Scheduled, Completed, Cancelled
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    donor = relationship("User", foreign_keys=[donor_id])
    facility = relationship("Facility", foreign_keys=[facility_id])

    def to_dict(self):
        return {
            "id": self.id,
            "donor_id": self.donor_id,
            "facility_id": self.facility_id,
            "facility_name": self.facility.name if self.facility else "Medical Center",
            "appointment_date": self.appointment_date.isoformat() if self.appointment_date else None,
            "time_slot": self.time_slot,
            "component": self.component,
            "status": self.status,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class DonationHistory(Base):
    __tablename__ = "donation_histories"

    id = Column(Integer, primary_key=True, index=True)
    donor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    facility_id = Column(Integer, ForeignKey("facilities.id"), nullable=True)
    facility_name = Column(String(120), nullable=False)
    donation_date = Column(Date, nullable=False)
    component = Column(String(30), default="Whole Blood", nullable=False)
    units_donated = Column(Integer, default=1, nullable=False)
    certificate_code = Column(String(50), unique=True, nullable=True)
    hemoglobin_g_dl = Column(String(10), default="14.2", nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "donor_id": self.donor_id,
            "facility_id": self.facility_id,
            "facility_name": self.facility_name,
            "donation_date": self.donation_date.isoformat() if self.donation_date else None,
            "component": self.component,
            "units_donated": self.units_donated,
            "certificate_code": self.certificate_code,
            "hemoglobin_g_dl": self.hemoglobin_g_dl,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
