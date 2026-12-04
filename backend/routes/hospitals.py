from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.models.facility import Facility
from backend.schemas.facility import FacilityResponse
from backend.services.inventory_service import InventoryService
from backend.services.location_service import (
    find_nearby_real_hospitals,
    forward_geocode,
    haversine_km,
)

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

def _serialize_network_facilities(
    db: Session,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
):
    facilities = db.query(Facility).all()
    network_data = []

    for fac in facilities:
        summary = InventoryService.get_inventory_summary(db, facility_id=fac.id)
        dist = None
        if lat is not None and lng is not None and fac.latitude is not None and fac.longitude is not None:
            dist = haversine_km(lat, lng, fac.latitude, fac.longitude)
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
            "distance_km": dist,
            "is_verified": fac.is_verified,
            "is_partner": True,
            "is_demo": fac.is_demo,
            "total_available_units": summary["total_available_units"],
            "total_reserved_units": summary["total_reserved_units"],
            "near_expiry_units": summary["near_expiry_units"],
            "low_stock_alerts_count": len(summary["low_stock_alerts"])
        })

    if lat is not None and lng is not None:
        network_data.sort(key=lambda f: f["distance_km"] if f["distance_km"] is not None else 999999)
    return network_data


@router.get("/network")
def get_hospital_network(
    lat: Optional[float] = Query(None, ge=-90, le=90, description="Optional user latitude for distance sorting"),
    lng: Optional[float] = Query(None, ge=-180, le=180, description="Optional user longitude for distance sorting"),
    db: Session = Depends(get_db)
):
    """
    Returns full network directory of hospitals and blood banks with summary stock,
    active coordinates, optional distance from user, and contact details.
    """
    network_data = _serialize_network_facilities(db, lat=lat, lng=lng)

    return {
        "network_count": len(network_data),
        "hospitals_count": sum(1 for f in network_data if f["facility_type"] == "hospital"),
        "blood_banks_count": sum(1 for f in network_data if f["facility_type"] == "blood_bank"),
        "facilities": network_data
    }


@router.get("/geocode")
async def geocode_location(
    q: str = Query(..., min_length=2, description="City, locality, or address query")
):
    """Resolve a city, locality, or address string into coordinates."""
    match = await forward_geocode(q)
    if not match:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Could not resolve location for '{q}'."
        )
    return match


@router.get("/nearby")
async def get_nearby_hospitals(
    lat: float = Query(..., ge=-90, le=90, description="Current user latitude"),
    lng: float = Query(..., ge=-180, le=180, description="Current user longitude"),
    radius_km: float = Query(10.0, ge=1.0, le=50.0, description="Search radius in kilometers"),
    db: Session = Depends(get_db),
):
    """
    Detect current locality from coordinates and fetch real nearby hospitals and blood banks
    from OpenStreetMap along with distance-ranked HEMO LINK partner facilities.
    """
    live_data = await find_nearby_real_hospitals(lat=lat, lng=lng, radius_km=radius_km)
    partner_facilities = _serialize_network_facilities(db, lat=lat, lng=lng)
    nearby_partner_facilities = [
        f for f in partner_facilities
        if f["distance_km"] is not None and f["distance_km"] <= radius_km
    ]

    return {
        **live_data,
        "partner_facilities": partner_facilities,
        "nearby_partner_count": len(nearby_partner_facilities),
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
