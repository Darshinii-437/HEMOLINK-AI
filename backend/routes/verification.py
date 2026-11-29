from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.facility import Facility
from backend.models.user import User
from backend.models.donor import DonorProfile
from backend.models.camp import DonationCamp
from backend.models.organ import OrganPledge, OrganCoordination
from backend.models.emergency_request import EmergencyRequest
from backend.services.inventory_service import InventoryService

router = APIRouter(tags=["Verification & Admin Governance"])

@router.get("/verification/check")
def check_verification_status(
    query: str = Query(..., min_length=2, description="Facility license, name, donor phone, or pledge code"),
    db: Session = Depends(get_db)
):
    """
    Public registry verification lookup for hospitals, blood banks,
    registered donors, and organ pledge certificates.
    """
    clean_q = query.strip()

    # 1. Check Facilities
    fac = db.query(Facility).filter(
        (Facility.name.ilike(f"%{clean_q}%")) |
        (Facility.contact_phone.ilike(f"%{clean_q}%")) |
        (Facility.contact_email.ilike(f"%{clean_q}%"))
    ).first()

    if fac:
        return {
            "entity_type": "Facility",
            "name": fac.name,
            "category": fac.facility_type.replace("_", " ").title(),
            "identifier": f"FAC-LIC-{fac.id:04d}",
            "city": fac.city,
            "state": fac.state,
            "is_verified": fac.is_verified,
            "status": "Verified & Accredited" if fac.is_verified else "Verification Pending / Under Audit",
            "compliance_authority": "State Blood Transfusion Council (SBTC) / NABH",
            "message": "Authorized healthcare facility operating in regional network."
            if fac.is_verified else "Facility registration is under regulatory inspection."
        }

    # 2. Check Organ Pledge Code
    pledge = db.query(OrganPledge).filter(OrganPledge.pledge_code.ilike(clean_q)).first()
    if pledge:
        return {
            "entity_type": "Organ Pledge",
            "name": pledge.full_name,
            "category": "Registered Organ Donor",
            "identifier": pledge.pledge_code,
            "city": pledge.city,
            "state": pledge.state,
            "is_verified": True,
            "status": "Officially Registered with NOTTO Protocol",
            "compliance_authority": "National Organ & Tissue Transplant Organisation (NOTTO)",
            "message": f"Verified donor pledge for: {pledge.organs_pledged}."
        }

    # 3. Check Registered Donor by Phone or Email
    user = db.query(User).filter(
        (User.phone == clean_q) | (User.email == clean_q.lower())
    ).first()
    if user:
        return {
            "entity_type": "Registered Donor",
            "name": user.full_name,
            "category": f"Blood Donor ({user.blood_group or 'Registered'})",
            "identifier": f"DNR-ID-{user.id:05d}",
            "city": user.city,
            "state": user.state,
            "is_verified": user.is_verified,
            "status": "Verified Voluntary Donor" if user.is_verified else "Pending Mobile Verification",
            "compliance_authority": "HEMO LINK Community Donor Registry",
            "message": "Enrolled in active emergency blood response network."
        }

    return {
        "entity_type": "Unknown",
        "name": query,
        "is_verified": False,
        "status": "Record Not Located",
        "compliance_authority": "Central Verification Registry",
        "message": f"No facility, donor, or pledge certificate found matching '{query}'. Please check spelling or license number."
    }

@router.get("/admin/overview")
def get_admin_overview(db: Session = Depends(get_db)):
    """Executive governance metrics, facility compliance counts, and network health."""
    total_facilities = db.query(Facility).count()
    verified_facilities = db.query(Facility).filter(Facility.is_verified == True).count()
    total_users = db.query(User).count()
    total_donors = db.query(User).filter(User.role == "donor").count()
    total_camps = db.query(DonationCamp).count()
    total_pledges = db.query(OrganPledge).count()
    active_emergencies = db.query(EmergencyRequest).filter(
        EmergencyRequest.status.notin_(["Fulfilled", "Cancelled"])
    ).count()

    summary = InventoryService.get_inventory_summary(db)

    return {
        "platform_name": "HEMO LINK Governance Console",
        "total_facilities": total_facilities,
        "verified_facilities": verified_facilities,
        "pending_verification_facilities": total_facilities - verified_facilities,
        "total_registered_users": total_users,
        "total_voluntary_donors": total_donors,
        "total_active_camps": total_camps,
        "total_organ_pledges": total_pledges,
        "active_emergency_cases": active_emergencies,
        "total_units_in_network": summary["total_available_units"],
        "total_reserved_units": summary["total_reserved_units"],
        "near_expiry_units": summary["near_expiry_units"],
        "system_status": "All Critical Microservices Operational"
    }

@router.patch("/admin/facilities/{id}/verify")
def toggle_facility_verification(
    id: int,
    verified: bool = Query(..., description="Set verification state"),
    db: Session = Depends(get_db)
):
    """Admin endpoint to approve or suspend facility accreditation."""
    fac = db.query(Facility).filter(Facility.id == id).first()
    if not fac:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found.")

    fac.is_verified = verified
    db.commit()

    return {
        "status": "success",
        "facility_id": id,
        "facility_name": fac.name,
        "is_verified": fac.is_verified,
        "message": f"Facility accreditation status set to {'VERIFIED' if verified else 'UNVERIFIED'}."
    }
