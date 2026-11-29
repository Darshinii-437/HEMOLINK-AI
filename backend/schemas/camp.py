from typing import Optional
from pydantic import BaseModel, Field

class CampCreate(BaseModel):
    title: str = Field(..., min_length=3)
    organizer_name: str
    venue_address: str
    city: str = "Metro City"
    state: str = "State Central"
    start_date: str # YYYY-MM-DD
    end_date: str # YYYY-MM-DD
    time_schedule: str = "09:00 AM - 05:00 PM"
    contact_phone: str
    contact_email: str
    target_units: int = Field(100, ge=10)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = None

class CampRegistrationCreate(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=5)
    phone: str = Field(..., min_length=7)
    blood_group: str
    preferred_time: str = "10:00 AM"
    donor_id: Optional[int] = None
