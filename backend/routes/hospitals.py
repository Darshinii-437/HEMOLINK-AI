from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.models.facility import Facility
from backend.schemas.facility import FacilityResponse
from backend.services.inventory_service import InventoryService

router = APIRouter(prefix="/hospitals", tags=["Hospitals & Facilities Network"])

@router.get("", response_model=List[FacilityResponse])
def list_facilities(
    facility_type: Optional[str] = Query(None, description="hospital or blood_bank"),
    is_verified: Optional[bool] = Query(None, description="Filter verified facilities"),
    db: Session = Depends(get_db)
):
    """List participating healthcare facilities and blood banks."""
    query = db.query(Facility)
    if facility_type:
        query = query.filter(Facility.facility_type == facility_type)
    if is_verified is not None:
        query = query.filter(Facility.is_verified == is_verified)
    facilities = query.all()
    return [FacilityResponse.model_validate(f) for f in facilities]

@router.get("/network")
def get_hospital_network(db: Session = Depends(get_db)):
    """
    Returns full network directory of hospitals and blood banks with summary stock,
    active coordinates, and contact details for cross-facility coordination.
    """
    facilities = db.query(Facility).all()
    network_data = []

    for fac in facilities:
        summary = InventoryService.get_inventory_summary(db, facility_id=fac.id)
        network_data.append({
            "id": fac.id,
            "name": fac.name,
            "facility_type": fac.facility_type,
            "address": fac.address,
            "city": fac.city,
            "state": fac.state,
            "contact_phone": fac.contact_phone,
            "contact_email": fac.contact_email,
            "latitude": fac.latitude,
            "longitude": fac.longitude,
            "is_verified": fac.is_verified,
            "is_demo": fac.is_demo,
            "total_available_units": summary["total_available_units"],
            "total_reserved_units": summary["total_reserved_units"],
            "near_expiry_units": summary["near_expiry_units"],
            "low_stock_alerts_count": len(summary["low_stock_alerts"])
        })

    return {
        "network_count": len(network_data),
        "hospitals_count": sum(1 for f in network_data if f["facility_type"] == "hospital"),
        "blood_banks_count": sum(1 for f in network_data if f["facility_type"] == "blood_bank"),
        "facilities": network_data
    }

@router.get("/{id}")
def get_facility_details(id: int, db: Session = Depends(get_db)):
    """Retrieve full facility profile and its local inventory summary."""
    fac = db.query(Facility).filter(Facility.id == id).first()
    if not fac:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Facility with ID {id} not found."
        )

    summary = InventoryService.get_inventory_summary(db, facility_id=id)
    return {
        "facility": FacilityResponse.model_validate(fac),
        "inventory_summary": summary
    }
