from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from backend.database.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(120), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    full_name = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    role = Column(String(30), default="donor", nullable=False) # donor, hospital, blood_bank, admin
    blood_group = Column(String(10), nullable=True) # A+, A-, B+, B-, AB+, AB-, O+, O-
    city = Column(String(60), nullable=False, default="Metro City")
    state = Column(String(60), nullable=False, default="State Central")
    is_verified = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=True)
    otp_code = Column(String(10), nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "full_name": self.full_name,
            "phone": self.phone,
            "role": self.role,
            "blood_group": self.blood_group,
            "city": self.city,
            "state": self.state,
            "is_verified": self.is_verified,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
