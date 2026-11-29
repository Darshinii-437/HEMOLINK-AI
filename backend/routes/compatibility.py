from fastapi import APIRouter
from backend.schemas.compatibility import (
    CompatibilityCheckRequest, CompatibilityCheckResponse, CLINICAL_DISCLAIMER
)
from backend.services.compatibility_service import (
    check_blood_compatibility, RBC_COMPATIBILITY_RULES, ANTIGEN_PROFILES
)

router = APIRouter(prefix="/compatibility", tags=["Compatibility Assist"])

@router.post("/check", response_model=CompatibilityCheckResponse)
def check_compatibility(req: CompatibilityCheckRequest):
    """
    Component-aware blood compatibility check.
    Implements validated Red Blood Cell (RBC) ABO/Rh(D) rules with strict clinical disclaimers.
    Unsupported components return clear clinical guidance.
    """
    return check_blood_compatibility(
        recipient_group=req.recipient_blood_group,
        donor_group=req.donor_blood_group,
        component=req.component
    )

@router.get("/matrix")
def get_compatibility_matrix():
    """
    Returns the baseline RBC ABO/Rh compatibility lookup matrix and antigen/antibody reference profiles.
    """
    return {
        "component": "RBC",
        "supported_rules": RBC_COMPATIBILITY_RULES,
        "antigen_profiles": ANTIGEN_PROFILES,
        "universal_rbc_donor": "O-",
        "universal_rbc_recipient": "AB+",
        "disclaimer": CLINICAL_DISCLAIMER
    }
