from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class RequestStatusHistory(Base):
    __tablename__ = "request_status_histories"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("emergency_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(40), nullable=True)
    new_status = Column(String(40), nullable=False)
    updated_by = Column(String(100), nullable=False, default="System")
    notes = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    request = relationship("EmergencyRequest", back_populates="status_history")

    def to_dict(self):
        return {
            "id": self.id,
            "request_id": self.request_id,
            "previous_status": self.previous_status,
            "new_status": self.new_status,
            "updated_by": self.updated_by,
            "notes": self.notes,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None
        }
