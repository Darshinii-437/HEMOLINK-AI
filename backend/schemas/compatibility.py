from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from backend.schemas.inventory import VALID_BLOOD_GROUPS

CLINICAL_DISCLAIMER = (
    "CLINICAL SAFETY WARNING: This tool provides preliminary decision-support logic based solely on standard ABO/Rh(D) "
    "antigen-antibody models for Red Blood Cells (RBC). It is NOT a transfusion authorization or clinical prescription. "
    "Qualified blood-bank and clinical staff MUST perform patient ABO/Rh verification, irregular red cell antibody "
    "screening, crossmatching, and suitability checks under applicable clinical protocols prior to issuing or infusing blood products."
)

class CompatibilityCheckRequest(BaseModel):
    recipient_blood_group: str
    donor_blood_group: str
    component: str = "RBC"

    @field_validator("recipient_blood_group", "donor_blood_group")
    @classmethod
    def validate_blood_group(cls, v: str) -> str:
        clean = v.strip().upper()
        if clean not in VALID_BLOOD_GROUPS:
            raise ValueError(f"Invalid blood group '{v}'. Must be one of {VALID_BLOOD_GROUPS}")
        return clean

class CompatibleDonorGroup(BaseModel):
    blood_group: str
    is_identical: bool
    notes: str

class CompatibilityCheckResponse(BaseModel):
    recipient_blood_group: str
    donor_blood_group: str
    component: str
    is_compatible: bool
    supported: bool = True
    compatibility_type: str # e.g. "Exact Match", "Compatible RBC Alternative", "Incompatible"
    explanation: str
    antibody_antigen_details: str
    compatible_donor_groups_for_recipient: List[CompatibleDonorGroup] = []
    is_authoritative: bool = False
    clinical_disclaimer: str = CLINICAL_DISCLAIMER
