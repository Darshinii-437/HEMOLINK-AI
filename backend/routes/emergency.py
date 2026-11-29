from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.schemas.emergency import (
    EmergencyRequestCreate, EmergencyRequestStatusUpdate,
    EmergencyRequestResponse, EmergencyRequestCreateResponse,
    EmergencySimulationRequest, EmergencySimulationResponse
)
from backend.services.emergency_service import EmergencyService

router = APIRouter(prefix="/emergency", tags=["Emergency Requests"])

@router.post("/requests", response_model=EmergencyRequestCreateResponse, status_code=status.HTTP_201_CREATED)
def create_emergency_request(data: EmergencyRequestCreate, db: Session = Depends(get_db)):
    """
    Submit a new emergency blood coordination request.
    Generates a unique request tracking ID (e.g., LL-1001), initializes status,
    and conducts an immediate regional inventory lookup for potential matching sources.
    """
    result = EmergencyService.create_request(db, data)
    return EmergencyRequestCreateResponse(**result)

@router.get("/requests", response_model=List[EmergencyRequestResponse])
def list_emergency_requests(
    facility_id: Optional[int] = Query(None, description="Filter by requesting facility"),
    urgency: Optional[str] = Query(None, description="Filter by Routine, Urgent, or Critical"),
    status: Optional[str] = Query(None, description="Filter by request lifecycle status"),
    blood_group: Optional[str] = Query(None, description="Filter by blood group"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Retrieve all emergency blood requests with filtering and chronological sorting."""
    reqs = EmergencyService.list_requests(
        db=db,
        facility_id=facility_id,
        urgency=urgency,
        status_filter=status,
        blood_group=blood_group,
        skip=skip,
        limit=limit
    )
    return [EmergencyRequestResponse.model_validate(r) for r in reqs]

@router.get("/requests/{id}", response_model=EmergencyRequestResponse)
def get_emergency_request(id: str, db: Session = Depends(get_db)):
    """
    Retrieve an emergency blood request by internal ID or public code (e.g., 'LL-1001').
    Includes recorded status lifecycle history and matched facility details.
    """
    req = EmergencyService.get_by_code_or_id(db, id)
    return EmergencyRequestResponse.model_validate(req)

@router.patch("/requests/{id}/status", response_model=EmergencyRequestResponse)
def update_emergency_request_status(
    id: str,
    update_data: EmergencyRequestStatusUpdate,
    db: Session = Depends(get_db)
):
    """
    Transition request lifecycle status (e.g., 'Awaiting Hospital Confirmation' -> 'Fulfilled').
    Records every transition in audit history.
    """
    req = EmergencyService.update_request_status(db, id, update_data)
    return EmergencyRequestResponse.model_validate(req)

@router.post("/simulate", response_model=EmergencySimulationResponse, status_code=status.HTTP_201_CREATED)
def run_emergency_simulation(
    sim_data: EmergencySimulationRequest,
    db: Session = Depends(get_db)
):
    """
    Execute an automated end-to-end emergency blood coordination simulation.
    Orchestrates requisition, compatibility check, AI multi-factor facility scoring,
    real batch reservation, and status progression to fulfillment with audit trail.
    """
    res = EmergencyService.run_emergency_simulation(db, sim_data)
    return EmergencySimulationResponse(**res)

