from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.schemas.inventory import (
    InventoryResponse, InventoryCreate, InventoryUpdate, StockOperation
)
from backend.services.inventory_service import InventoryService

router = APIRouter(prefix="/blood", tags=["Blood Inventory"])

@router.get("/search", response_model=List[InventoryResponse])
def search_blood(
    blood_group: Optional[str] = Query(None, description="Blood group e.g. O+, A-"),
    component: Optional[str] = Query(None, description="Component e.g. RBC, Platelets"),
    exclude_expired: bool = Query(True, description="Exclude expired units"),
    facility_type: Optional[str] = Query(None, description="hospital or blood_bank"),
    db: Session = Depends(get_db)
):
    """Search active blood inventory across participating facilities."""
    items = InventoryService.list_inventory(
        db=db,
        blood_group=blood_group,
        component=component,
        exclude_expired=exclude_expired,
        facility_type=facility_type,
        verification_status="verified"
    )
    return [InventoryResponse.model_validate(i) for i in items]

@router.get("/inventory", response_model=List[InventoryResponse])
def list_inventory(
    facility_id: Optional[int] = Query(None, description="Filter by facility ID"),
    facility_type: Optional[str] = Query(None, description="Filter by facility type"),
    blood_group: Optional[str] = Query(None, description="Filter by blood group"),
    component: Optional[str] = Query(None, description="Filter by component"),
    exclude_expired: bool = Query(False, description="Filter out expired inventory"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """List blood inventory records with filtering and pagination."""
    items = InventoryService.list_inventory(
        db=db,
        facility_id=facility_id,
        facility_type=facility_type,
        blood_group=blood_group,
        component=component,
        exclude_expired=exclude_expired,
        skip=skip,
        limit=limit
    )
    return [InventoryResponse.model_validate(i) for i in items]

@router.get("/inventory/summary")
def get_inventory_summary(
    facility_id: Optional[int] = Query(None, description="Filter summary by facility ID"),
    db: Session = Depends(get_db)
):
    """Get aggregated blood inventory KPIs, near-expiry count, and low-stock warnings."""
    return InventoryService.get_inventory_summary(db=db, facility_id=facility_id)

@router.get("/inventory/{id}", response_model=InventoryResponse)
def get_inventory_item(id: int, db: Session = Depends(get_db)):
    """Retrieve details for a single inventory record."""
    inv = InventoryService.get_inventory(db, id)
    return InventoryResponse.model_validate(inv)

@router.post("/inventory", response_model=InventoryResponse, status_code=status.HTTP_201_CREATED)
def create_inventory_item(data: InventoryCreate, db: Session = Depends(get_db)):
    """Create a new blood inventory record."""
    inv = InventoryService.create_inventory(db, data)
    return InventoryResponse.model_validate(inv)

@router.patch("/inventory/{id}", response_model=InventoryResponse)
def update_inventory_item(id: int, data: InventoryUpdate, db: Session = Depends(get_db)):
    """Update stock counts, verification status, or batch details."""
    inv = InventoryService.update_inventory(db, id, data)
    return InventoryResponse.model_validate(inv)

@router.post("/inventory/{id}/reserve", response_model=InventoryResponse)
def reserve_stock(id: int, op: StockOperation, db: Session = Depends(get_db)):
    """Reserve verified, non-expired units for emergency coordination."""
    inv = InventoryService.reserve_units(db, id, op)
    return InventoryResponse.model_validate(inv)

@router.post("/inventory/{id}/release", response_model=InventoryResponse)
def release_stock(id: int, op: StockOperation, db: Session = Depends(get_db)):
    """Release previously reserved units back into eligible available stock."""
    inv = InventoryService.release_units(db, id, op)
    return InventoryResponse.model_validate(inv)
