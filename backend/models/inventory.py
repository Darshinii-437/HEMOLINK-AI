from datetime import datetime, timezone, date
from sqlalchemy import Column, Integer, String, Boolean, Date, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from backend.database.database import Base

class Inventory(Base):
    __tablename__ = "inventories"

    id = Column(Integer, primary_key=True, index=True)
    facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="CASCADE"), nullable=False, index=True)
    blood_group = Column(String(5), nullable=False, index=True)
    component = Column(String(50), nullable=False, default="RBC", index=True)
    available_units = Column(Integer, nullable=False, default=0)
    reserved_units = Column(Integer, nullable=False, default=0)
    expiry_date = Column(Date, nullable=False, index=True)
    batch_number = Column(String(50), nullable=True)
    verification_status = Column(String(30), nullable=False, default="verified") # "verified", "unverified", "quarantined"
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        CheckConstraint('available_units >= 0', name='check_available_units_non_negative'),
        CheckConstraint('reserved_units >= 0', name='check_reserved_units_non_negative'),
    )

    facility = relationship("Facility", back_populates="inventories")
    transactions = relationship("InventoryTransaction", back_populates="inventory", cascade="all, delete-orphan")

    @property
    def is_expired(self) -> bool:
        if isinstance(self.expiry_date, datetime):
            return self.expiry_date.date() < date.today()
        elif isinstance(self.expiry_date, date):
            return self.expiry_date < date.today()
        return False

    @property
    def days_until_expiry(self) -> int:
        target = self.expiry_date.date() if isinstance(self.expiry_date, datetime) else self.expiry_date
        return (target - date.today()).days

    @property
    def facility_name(self):
        return self.facility.name if self.facility else None

    @property
    def facility_type(self):
        return self.facility.facility_type if self.facility else None

    @property
    def facility_city(self):
        return self.facility.city if self.facility else None

    def to_dict(self):
        exp_str = self.expiry_date.isoformat() if self.expiry_date else None
        return {
            "id": self.id,
            "facility_id": self.facility_id,
            "facility_name": self.facility.name if self.facility else None,
            "facility_type": self.facility.facility_type if self.facility else None,
            "blood_group": self.blood_group,
            "component": self.component,
            "available_units": self.available_units,
            "reserved_units": self.reserved_units,
            "expiry_date": exp_str,
            "days_until_expiry": self.days_until_expiry,
            "is_expired": self.is_expired,
            "batch_number": self.batch_number,
            "verification_status": self.verification_status,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }
