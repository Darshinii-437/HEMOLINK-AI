from typing import List, Dict, Tuple
from backend.schemas.compatibility import (
    CompatibilityCheckResponse, CompatibleDonorGroup, CLINICAL_DISCLAIMER
)

# Explicit ABO/Rh(D) Red Blood Cell (RBC) compatibility lookup table
# Key: Recipient Blood Group -> Tuple of compatible Donor Blood Groups
RBC_COMPATIBILITY_RULES: Dict[str, Tuple[str, ...]] = {
    "O-": ("O-",),
    "O+": ("O-", "O+"),
    "A-": ("O-", "A-"),
    "A+": ("O-", "O+", "A-", "A+"),
    "B-": ("O-", "B-"),
    "B+": ("O-", "O+", "B-", "B+"),
    "AB-": ("O-", "A-", "B-", "AB-"),
    "AB+": ("O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"),
}

ANTIGEN_PROFILES = {
    "O-": {"antigens": "None (H-antigen only)", "antibodies": "Anti-A, Anti-B", "rh_d": "Negative"},
    "O+": {"antigens": "Rh(D)", "antibodies": "Anti-A, Anti-B", "rh_d": "Positive"},
    "A-": {"antigens": "A", "antibodies": "Anti-B", "rh_d": "Negative"},
    "A+": {"antigens": "A, Rh(D)", "antibodies": "Anti-B", "rh_d": "Positive"},
    "B-": {"antigens": "B", "antibodies": "Anti-A", "rh_d": "Negative"},
    "B+": {"antigens": "B, Rh(D)", "antibodies": "Anti-A", "rh_d": "Positive"},
    "AB-": {"antigens": "A, B", "antibodies": "None", "rh_d": "Negative"},
    "AB+": {"antigens": "A, B, Rh(D)", "antibodies": "None", "rh_d": "Positive"},
}

def get_compatible_rbc_donors(recipient_group: str) -> List[str]:
    """Returns the list of compatible RBC donor blood groups for a given recipient."""
    return list(RBC_COMPATIBILITY_RULES.get(recipient_group.upper(), ()))

def check_blood_compatibility(
    recipient_group: str,
    donor_group: str,
    component: str = "RBC"
) -> CompatibilityCheckResponse:
    rec_clean = recipient_group.strip().upper()
    don_clean = donor_group.strip().upper()
    comp_clean = component.strip()

    # Rule: RBC rules do NOT apply to Plasma, Platelets, or Whole Blood.
    if comp_clean.upper() not in ["RBC", "PACKED RED BLOOD CELLS"]:
        return CompatibilityCheckResponse(
            recipient_blood_group=rec_clean,
            donor_blood_group=don_clean,
            component=comp_clean,
            is_compatible=False,
            supported=False,
            compatibility_type="Unsupported Component Lookup",
            explanation=(
                f"Compatibility rules for '{comp_clean}' are NOT currently validated in this decision-support module. "
                "Warning: RBC ABO/Rh compatibility rules differ fundamentally from Plasma/Platelet/Cryoprecipitate rules "
                "(e.g., AB plasma is the universal plasma donor, whereas O plasma contains anti-A and anti-B antibodies). "
                "Consult clinical transfusion protocols directly."
            ),
            antibody_antigen_details="N/A - Component lookup unavailable",
            compatible_donor_groups_for_recipient=[],
            is_authoritative=False,
            clinical_disclaimer=CLINICAL_DISCLAIMER
        )

    compatible_donors = RBC_COMPATIBILITY_RULES.get(rec_clean, ())
    is_compatible = don_clean in compatible_donors
    is_exact = rec_clean == don_clean

    rec_info = ANTIGEN_PROFILES.get(rec_clean, {})
    don_info = ANTIGEN_PROFILES.get(don_clean, {})

    if is_exact:
        comp_type = "Exact ABO/Rh Match"
        explanation = (
            f"Exact match: Recipient ({rec_clean}) and donor ({don_clean}) share the same ABO/Rh status. "
            f"RBC antigens match standard profile ({rec_info.get('antigens', 'N/A')})."
        )
    elif is_compatible:
        comp_type = "Compatible RBC Alternative"
        explanation = (
            f"Compatible alternative: Donor RBCs ({don_clean}) lack antigens corresponding to recipient circulating "
            f"antibodies ({rec_info.get('antibodies', 'None')}). Safe for emergency RBC transfusion protocol if exact match unavailable."
        )
    else:
        comp_type = "Incompatible (Hemolytic Risk)"
        explanation = (
            f"INCOMPATIBLE: Donor {don_clean} carries antigens ({don_info.get('antigens', 'N/A')}) that react violently "
            f"with recipient {rec_clean} circulating plasma antibodies ({rec_info.get('antibodies', 'None')}). "
            "Transfusing will trigger acute intravascular hemolysis."
        )

    details = (
        f"Recipient ({rec_clean}): Antigens: {rec_info.get('antigens')}, Plasma Antibodies: {rec_info.get('antibodies')}, Rh(D): {rec_info.get('rh_d')}. "
        f"Donor ({don_clean}): Antigens: {don_info.get('antigens')}, Rh(D): {don_info.get('rh_d')}."
    )

    donor_list = []
    for g in compatible_donors:
        notes = "Identical match" if g == rec_clean else "Compatible alternative RBC donor"
        if g == "O-":
            notes += " (Universal RBC donor)"
        donor_list.append(CompatibleDonorGroup(
            blood_group=g,
            is_identical=(g == rec_clean),
            notes=notes
        ))

    return CompatibilityCheckResponse(
        recipient_blood_group=rec_clean,
        donor_blood_group=don_clean,
        component="RBC",
        is_compatible=is_compatible,
        supported=True,
        compatibility_type=comp_type,
        explanation=explanation,
        antibody_antigen_details=details,
        compatible_donor_groups_for_recipient=donor_list,
        is_authoritative=False,
        clinical_disclaimer=CLINICAL_DISCLAIMER
    )
