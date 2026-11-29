from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime

class FacilityBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    facility_type: str = Field(..., pattern="^(hospital|blood_bank)$")
    address: str = Field(..., min_length=3)
    city: str = Field(..., min_length=2)
    state: str = Field(..., min_length=2)
    contact_phone: str = Field(..., min_length=5)
    contact_email: str = Field(..., min_length=5)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_verified: bool = True
    is_demo: bool = True

class FacilityCreate(FacilityBase):
    pass

class FacilityResponse(FacilityBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[datetime] = None
