from typing import Optional
from pydantic import BaseModel, Field

class OrganPledgeCreate(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=5)
    phone: str = Field(..., min_length=7)
    date_of_birth: Optional[str] = None
    blood_group: str
    organs_pledged: str # e.g. "Kidneys, Liver, Heart, Corneas"
    address: Optional[str] = None
    city: str = "Metro City"
    state: str = "State Central"
    emergency_contact_name: str
    emergency_contact_phone: str

class OrganCoordinationCreate(BaseModel):
    organ_type: str # Heart, Liver, Kidney, Lung, Pancreas
    donor_blood_group: str
    recipient_blood_group: Optional[str] = "O+"
    retrieval_hospital_id: Optional[int] = None
    retrieval_facility_id: Optional[int] = None
    destination_hospital_id: Optional[int] = None
    destination_facility_id: Optional[int] = None
    urgency: str = "Critical"
    max_ischemia_hours: Optional[float] = 4.0
    ischemia_limit_hours: Optional[float] = None
    coordinator_name: str = "Dr. V. Ramanathan, State NOTTO Officer"
    coordinator_phone: str = "+1-555-0188"
    notes: Optional[str] = None
    clinical_summary: Optional[str] = None

class OrganTransportStageUpdate(BaseModel):
    current_stage: str # Dispatch Prepared, Green Corridor Activated, In Transit, Airport Transfer, Destination Arrival, Surgical Handoff
    eta_minutes: Optional[int] = None
    cold_chain_temp_celsius: Optional[float] = None
    status_notes: Optional[str] = None
    notes: Optional[str] = None
