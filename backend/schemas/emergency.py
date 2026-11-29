from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from backend.schemas.inventory import VALID_BLOOD_GROUPS, VALID_COMPONENTS

VALID_URGENCIES = ["Routine", "Urgent", "Critical"]
VALID_STATUSES = [
    "Submitted",
    "Verification Pending",
    "Searching",
    "Potential Source Found",
    "Awaiting Hospital Confirmation",
    "Fulfilled",
    "Cancelled"
]

class EmergencyRequestCreate(BaseModel):
    requesting_facility_id: Optional[int] = None
    hospital_id: Optional[int] = None # Alias for requesting_facility_id
    blood_group: str
    component: str = "RBC"
    units_required: int = Field(..., gt=0, description="Units required must be > 0")
    urgency: str = Field(default="Urgent")
    required_by: Optional[datetime] = None
    contact_name: Optional[str] = "Emergency Coordinator"
    contact_phone: Optional[str] = "555-0100"
    patient_id_anon: Optional[str] = None
    notes: Optional[str] = None

    @model_validator(mode="before")
    @classmethod
    def resolve_facility_id(cls, data):
        if isinstance(data, dict):
            if "requesting_facility_id" not in data or data["requesting_facility_id"] is None:
                if "hospital_id" in data and data["hospital_id"] is not None:
                    data["requesting_facility_id"] = data["hospital_id"]
        return data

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

    @field_validator("urgency")
    @classmethod
    def validate_urgency(cls, v: str) -> str:
        clean = v.strip().capitalize()
        if clean not in VALID_URGENCIES:
            raise ValueError(f"Invalid urgency '{v}'. Must be one of {VALID_URGENCIES}")
        return clean

class EmergencyRequestStatusUpdate(BaseModel):
    new_status: str
    updated_by: Optional[str] = "Staff"
    notes: Optional[str] = None
    matched_facility_id: Optional[int] = None
    units_fulfilled: Optional[int] = None

    @field_validator("new_status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        clean = v.strip()
        matched = next((s for s in VALID_STATUSES if s.lower() == clean.lower()), None)
        if not matched:
            raise ValueError(f"Invalid status '{v}'. Allowed statuses: {VALID_STATUSES}")
        return matched

class StatusHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_id: int
    previous_status: Optional[str] = None
    new_status: str
    updated_by: str
    notes: Optional[str] = None
    timestamp: Optional[datetime] = None

class EmergencyRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_code: str
    requesting_facility_id: Optional[int] = None
    requesting_facility_name: Optional[str] = None
    patient_id_anon: Optional[str] = None
    blood_group: str
    component: str
    units_required: int
    units_fulfilled: int
    urgency: str
    status: str
    required_by: Optional[datetime] = None
    contact_name: str
    contact_phone: str
    notes: Optional[str] = None
    matched_facility_id: Optional[int] = None
    matched_facility_name: Optional[str] = None
    is_demo: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    status_history: List[StatusHistoryItem] = []

class EmergencyRequestCreateResponse(BaseModel):
    request_id: str
    id: int
    status: str
    message: str
    blood_group: str
    component: str
    units_required: int
    urgency: str
    potential_sources_found: int = 0

class EmergencySimulationRequest(BaseModel):
    hospital_id: Optional[int] = Field(default=1, description="Requesting hospital ID")
    blood_group: str = Field(default="O-", description="Requested blood group")
    component: str = Field(default="RBC", description="Component type")
    units_required: int = Field(default=2, gt=0, description="Units required")
    urgency: str = Field(default="Critical", description="Urgency level")
    patient_id_anon: Optional[str] = Field(default="SIM-EMERG-902", description="Anonymized patient reference")
    auto_fulfill: bool = Field(default=True, description="Whether to automatically fulfill the lifecycle")

    @field_validator("blood_group")
    @classmethod
    def validate_bg(cls, v: str) -> str:
        clean = v.strip().upper()
        if clean not in VALID_BLOOD_GROUPS:
            raise ValueError(f"Invalid blood group '{v}'")
        return clean

class SimulationDispatchSlip(BaseModel):
    slip_number: str
    courier_callsign: str
    cold_chain_temp_celsius: float
    security_seal_hash: str
    issued_at: datetime
    transfusion_officer: str

class EmergencySimulationResponse(BaseModel):
    request_code: str
    request_id: int
    status: str
    blood_group: str
    component: str
    units_required: int
    units_fulfilled: int
    urgency: str
    requesting_hospital: Dict[str, Any]
    compatibility: Dict[str, Any]
    matched_source: Optional[Dict[str, Any]] = None
    inventory_batch: Optional[Dict[str, Any]] = None
    dispatch_slip: Optional[SimulationDispatchSlip] = None
    status_timeline: List[StatusHistoryItem] = []
    message: str

