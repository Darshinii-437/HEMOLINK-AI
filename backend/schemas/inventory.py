from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import Optional
from datetime import date, datetime

VALID_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
VALID_COMPONENTS = ["RBC", "Whole Blood", "Platelets", "Plasma", "Cryoprecipitate"]

class InventoryBase(BaseModel):
    facility_id: int
    blood_group: str
    component: str = "RBC"
    available_units: int = Field(ge=0, description="Available units must be >= 0")
    reserved_units: int = Field(default=0, ge=0, description="Reserved units must be >= 0")
    expiry_date: date
    batch_number: Optional[str] = None
    verification_status: str = Field(default="verified", pattern="^(verified|unverified|quarantined)$")
    is_demo: bool = True

    @field_validator("blood_group")
    @classmethod
    def validate_blood_group(cls, v: str) -> str:
        clean = v.strip().upper()
        if clean not in VALID_BLOOD_GROUPS:
            raise ValueError(f"Invalid blood group '{v}'. Must be one of {VALID_BLOOD_GROUPS}")
        return clean

    @field_validator("component")
    @classmethod
    def validate_component(cls, v: str) -> str:
        clean = v.strip()
        matched = next((c for c in VALID_COMPONENTS if c.lower() == clean.lower()), None)
        if not matched:
            raise ValueError(f"Invalid component '{v}'. Supported: {VALID_COMPONENTS}")
        return matched

class InventoryCreate(InventoryBase):
    pass

class InventoryUpdate(BaseModel):
    available_units: Optional[int] = Field(None, ge=0)
    reserved_units: Optional[int] = Field(None, ge=0)
    verification_status: Optional[str] = Field(None, pattern="^(verified|unverified|quarantined)$")
    expiry_date: Optional[date] = None
    batch_number: Optional[str] = None

class StockOperation(BaseModel):
    units: int = Field(..., gt=0, description="Units to reserve/release must be > 0")
    reason: Optional[str] = None
    performed_by: Optional[str] = "Staff"

class InventoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    facility_id: int
    facility_name: Optional[str] = None
    facility_type: Optional[str] = None
    facility_city: Optional[str] = None
    blood_group: str
    component: str
    available_units: int
    reserved_units: int
    expiry_date: date
    days_until_expiry: int
    is_expired: bool
    batch_number: Optional[str] = None
    verification_status: str
    is_demo: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
