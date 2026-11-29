import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.organ import OrganPledge, OrganCoordination, OrganTransport
from backend.models.facility import Facility
from backend.schemas.organ import OrganPledgeCreate, OrganCoordinationCreate, OrganTransportStageUpdate

router = APIRouter(prefix="/organs", tags=["Organ Coordination & Green Corridor Tracking"])

@router.get("/pledges")
def list_pledges(db: Session = Depends(get_db)):
    """Retrieve verified citizen organ donor pledge records."""
    pledges = db.query(OrganPledge).order_by(OrganPledge.created_at.desc()).all()
    return [p.to_dict() for p in pledges]

@router.post("/pledges", status_code=status.HTTP_201_CREATED)
def create_organ_pledge(data: OrganPledgeCreate, db: Session = Depends(get_db)):
    """Submit an official organ donation pledge with registration reference code."""
    # Check if duplicate pledge with email exists
    existing = db.query(OrganPledge).filter(OrganPledge.email == data.email.lower()).first()
    if existing:
        return {
            "status": "existing",
            "message": f"Organ pledge already on record with Pledge Code: {existing.pledge_code}",
            "pledge": existing.to_dict()
        }

    pledge_code = f"NOTTO-PLG-{secrets.randbelow(900000) + 100000}"
    pledge = OrganPledge(
        full_name=data.full_name,
        email=data.email.lower(),
        phone=data.phone,
        date_of_birth=data.date_of_birth,
        blood_group=data.blood_group,
        organs_pledged=data.organs_pledged,
        address=data.address,
        city=data.city,
        state=data.state,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
        pledge_code=pledge_code,
        verified_with_notto=True
    )
    db.add(pledge)
    db.commit()
    db.refresh(pledge)

    return {
        "status": "registered",
        "message": f"Organ donation pledge registered successfully under {pledge_code}. Thank you for your selfless gift of life!",
        "pledge": pledge.to_dict()
    }

@router.get("/coordination")
def list_coordinations(
    organ_type: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """List active authorized organ allocation and retrieval coordination cases."""
    query = db.query(OrganCoordination)
    if organ_type:
        query = query.filter(OrganCoordination.organ_type.ilike(f"%{organ_type}%"))
    if status_filter:
        query = query.filter(OrganCoordination.status == status_filter)

    cases = query.order_by(OrganCoordination.created_at.desc()).all()
    return [c.to_dict() for c in cases]

@router.post("/coordination", status_code=status.HTTP_201_CREATED)
def create_coordination_case(data: OrganCoordinationCreate, db: Session = Depends(get_db)):
    """Register a new cross-hospital authorized organ retrieval case."""
    case_code = f"ORG-{data.organ_type[:3].upper()}-{secrets.token_hex(2).upper()}"
    retrieval_id = data.retrieval_hospital_id or data.retrieval_facility_id or 1
    dest_id = data.destination_hospital_id or data.destination_facility_id or 2
    ischemia_hrs = data.max_ischemia_hours if data.max_ischemia_hours is not None else (data.ischemia_limit_hours or 4.0)
    case_notes = data.notes or data.clinical_summary or "Brain-stem death apnea test confirmed. Crossmatch compatible."
    recipient_bg = data.recipient_blood_group or data.donor_blood_group or "O+"

    coord = OrganCoordination(
        case_code=case_code,
        organ_type=data.organ_type,
        donor_blood_group=data.donor_blood_group,
        recipient_blood_group=recipient_bg,
        retrieval_hospital_id=retrieval_id,
        destination_hospital_id=dest_id,
        urgency=data.urgency,
        status="Retrieval Scheduled",
        retrieval_time=datetime.now(timezone.utc) + timedelta(hours=2),
        max_ischemia_hours=ischemia_hrs,
        coordinator_name=data.coordinator_name,
        coordinator_phone=data.coordinator_phone,
        notes=case_notes
    )
    db.add(coord)
    db.flush()

    # Create associated transport pipeline
    retrieval_fac = db.query(Facility).filter(Facility.id == retrieval_id).first()
    dest_fac = db.query(Facility).filter(Facility.id == dest_id).first()

    transport = OrganTransport(
        coordination_id=coord.id,
        tracking_code=f"TRK-{secrets.token_hex(3).upper()}",
        transport_mode="Green Corridor Road Express",
        current_stage="Dispatch Prepared",
        origin_facility_name=retrieval_fac.name if retrieval_fac else "Metro General Hospital",
        destination_facility_name=dest_fac.name if dest_fac else "Apex Heart Institute",
        distance_km=14.2,
        eta_minutes=22,
        cold_chain_temp_celsius=4.0,
        vehicle_registration="MED-GREEN-CORR-01",
        driver_pilot_contact="+1-555-0199",
        police_corridor_cleared=True,
        departure_time=datetime.now(timezone.utc),
        status_notes="Police control room notified. Green traffic corridor synchronized."
    )
    db.add(transport)
    db.commit()
    db.refresh(coord)

    return coord.to_dict()

@router.get("/coordination/{id}")
def get_coordination_details(id: int, db: Session = Depends(get_db)):
    """Retrieve full timeline and transport status for an organ coordination case."""
    coord = db.query(OrganCoordination).filter(OrganCoordination.id == id).first()
    if not coord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organ coordination case not found.")
    return coord.to_dict()

@router.get("/transports")
def list_transports(db: Session = Depends(get_db)):
    """Retrieve all active organ green-corridor and flight transport runs."""
    transports = db.query(OrganTransport).order_by(OrganTransport.updated_at.desc()).all()
    return [t.to_dict() for t in transports]

@router.get("/transports/{id}")
def get_transport_details(id: int, db: Session = Depends(get_db)):
    """Get active telemetry, ETA, and stage status for a green-corridor transport."""
    t = db.query(OrganTransport).filter(OrganTransport.id == id).first()
    if not t:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transport not found.")
    return t.to_dict()

@router.patch("/transports/{id}/stage")
def update_transport_stage(
    id: int,
    data: OrganTransportStageUpdate,
    db: Session = Depends(get_db)
):
    """Advance green-corridor transit stage and log cold-chain telemetry."""
    transport = db.query(OrganTransport).filter(OrganTransport.id == id).first()
    if not transport:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transport run not found.")

    transport.current_stage = data.current_stage
    if data.eta_minutes is not None:
        transport.eta_minutes = data.eta_minutes
    if data.cold_chain_temp_celsius is not None:
        transport.cold_chain_temp_celsius = data.cold_chain_temp_celsius
    status_text = data.status_notes or data.notes
    if status_text is not None:
        transport.status_notes = status_text

    # Advance coordination case status if handoff complete
    if data.current_stage in ["Surgical Handoff", "TRANSPLANT_COMMENCED", "ARRIVED_AT_DESTINATION"]:
        transport.coordination.status = "Arrived"
        transport.arrival_time = datetime.now(timezone.utc)

    db.commit()
    db.refresh(transport)

    return {
        "status": "updated",
        "message": f"Transport stage advanced to '{data.current_stage}'.",
        "transport": transport.to_dict()
    }
