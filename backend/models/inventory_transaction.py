from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(Integer, primary_key=True, index=True)
    inventory_id = Column(Integer, ForeignKey("inventories.id", ondelete="CASCADE"), nullable=False, index=True)
    transaction_type = Column(String(30), nullable=False) # "add", "adjust", "reserve", "release", "fulfill", "discard_expired"
    units = Column(Integer, nullable=False)
    reason = Column(Text, nullable=True)
    performed_by = Column(String(100), nullable=False, default="Staff")
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    inventory = relationship("Inventory", back_populates="transactions")

    def to_dict(self):
        return {
            "id": self.id,
            "inventory_id": self.inventory_id,
            "transaction_type": self.transaction_type,
            "units": self.units,
            "reason": self.reason,
            "performed_by": self.performed_by,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None
        }
