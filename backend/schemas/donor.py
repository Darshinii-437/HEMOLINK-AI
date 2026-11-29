from typing import Optional
from pydantic import BaseModel, Field

class DonorProfileUpdate(BaseModel):
    blood_group: Optional[str] = None
    gender: Optional[str] = None
    weight_kg: Optional[float] = Field(None, ge=45.0, le=250.0)
    is_available: Optional[bool] = None
    preferred_radius_km: Optional[int] = Field(None, ge=1, le=200)
    notify_email: Optional[bool] = None
    notify_sms: Optional[bool] = None
    notify_emergency: Optional[bool] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    volunteer_network_joined: Optional[bool] = None

class AppointmentCreate(BaseModel):
    facility_id: int
    appointment_date: str # YYYY-MM-DD
    time_slot: str
    component: str = "Whole Blood"
    notes: Optional[str] = None

class AlertResponseCreate(BaseModel):
    response_status: str = Field(..., description="Accepted or Declined")
    eta_minutes: Optional[int] = 30
    notes: Optional[str] = None

class AlertCreate(BaseModel):
    blood_group: str
    component: str = "RBC"
    urgency: str = "Critical"
    units_needed: int = Field(2, ge=1, le=50)
    facility_id: Optional[int] = None
    facility_name: Optional[str] = None
    facility_city: Optional[str] = "Metro City"
    request_code: Optional[str] = None
    message: str
