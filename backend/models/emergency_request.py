from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from backend.database.database import Base

class EmergencyRequest(Base):
    __tablename__ = "emergency_requests"

    id = Column(Integer, primary_key=True, index=True)
    request_code = Column(String(30), unique=True, index=True, nullable=False)
    requesting_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True, index=True)
    patient_id_anon = Column(String(50), nullable=True)
    blood_group = Column(String(5), nullable=False, index=True)
    component = Column(String(50), nullable=False, default="RBC", index=True)
    units_required = Column(Integer, nullable=False)
    units_fulfilled = Column(Integer, nullable=False, default=0)
    urgency = Column(String(20), nullable=False, default="Urgent") # "Routine", "Urgent", "Critical"
    status = Column(String(40), nullable=False, default="Submitted", index=True)
    # Status lifecycle: Submitted, Verification Pending, Searching, Potential Source Found, Awaiting Hospital Confirmation, Fulfilled, Cancelled
    required_by = Column(DateTime, nullable=True)
    contact_name = Column(String(100), nullable=False)
    contact_phone = Column(String(30), nullable=False)
    notes = Column(Text, nullable=True)
    matched_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True)
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        CheckConstraint('units_required > 0', name='check_units_required_positive'),
        CheckConstraint('units_fulfilled >= 0', name='check_units_fulfilled_non_negative'),
    )

    requesting_facility = relationship("Facility", foreign_keys=[requesting_facility_id], back_populates="requests_made")
    matched_facility = relationship("Facility", foreign_keys=[matched_facility_id], back_populates="requests_matched")
    status_history = relationship("RequestStatusHistory", back_populates="request", cascade="all, delete-orphan", order_by="RequestStatusHistory.timestamp.asc()")

    @property
    def requesting_facility_name(self):
        return self.requesting_facility.name if self.requesting_facility else None

    @property
    def matched_facility_name(self):
        return self.matched_facility.name if self.matched_facility else None

    def to_dict(self):
        return {
            "id": self.id,
            "request_code": self.request_code,
            "requesting_facility_id": self.requesting_facility_id,
            "requesting_facility_name": self.requesting_facility.name if self.requesting_facility else None,
            "patient_id_anon": self.patient_id_anon,
            "blood_group": self.blood_group,
            "component": self.component,
            "units_required": self.units_required,
            "units_fulfilled": self.units_fulfilled,
            "urgency": self.urgency,
            "status": self.status,
            "required_by": self.required_by.isoformat() if self.required_by else None,
            "contact_name": self.contact_name,
            "contact_phone": self.contact_phone,
            "notes": self.notes,
            "matched_facility_id": self.matched_facility_id,
            "matched_facility_name": self.matched_facility.name if self.matched_facility else None,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "status_history": [sh.to_dict() for sh in self.status_history] if self.status_history else []
        }
