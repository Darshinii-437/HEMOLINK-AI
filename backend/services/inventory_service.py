from datetime import date, datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from fastapi import HTTPException, status

from backend.models.inventory import Inventory
from backend.models.inventory_transaction import InventoryTransaction
from backend.models.facility import Facility
from backend.schemas.inventory import InventoryCreate, InventoryUpdate, StockOperation

class InventoryService:

    @staticmethod
    def get_inventory(db: Session, inventory_id: int) -> Inventory:
        inv = db.query(Inventory).filter(Inventory.id == inventory_id).first()
        if not inv:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Inventory record with ID {inventory_id} not found."
            )
        return inv

    @staticmethod
    def list_inventory(
        db: Session,
        facility_id: Optional[int] = None,
        facility_type: Optional[str] = None,
        blood_group: Optional[str] = None,
        component: Optional[str] = None,
        exclude_expired: bool = False,
        verification_status: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Inventory]:
        query = db.query(Inventory).join(Facility, Inventory.facility_id == Facility.id)

        if facility_id is not None:
            query = query.filter(Inventory.facility_id == facility_id)
        if facility_type is not None:
            query = query.filter(Facility.facility_type == facility_type)
        if blood_group is not None:
            query = query.filter(Inventory.blood_group == blood_group.strip().upper())
        if component is not None:
            query = query.filter(Inventory.component == component.strip())
        if verification_status is not None:
            query = query.filter(Inventory.verification_status == verification_status)
        if exclude_expired:
            today = date.today()
            query = query.filter(Inventory.expiry_date >= today)

        return query.order_by(Inventory.expiry_date.asc()).offset(skip).limit(limit).all()

    @staticmethod
    def create_inventory(db: Session, data: InventoryCreate) -> Inventory:
        # Check facility existence
        facility = db.query(Facility).filter(Facility.id == data.facility_id).first()
        if not facility:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Facility with ID {data.facility_id} not found."
            )

        inv = Inventory(
            facility_id=data.facility_id,
            blood_group=data.blood_group,
            component=data.component,
            available_units=data.available_units,
            reserved_units=data.reserved_units,
            expiry_date=data.expiry_date,
            batch_number=data.batch_number,
            verification_status=data.verification_status,
            is_demo=data.is_demo
        )
        db.add(inv)
        db.flush()

        # Log creation transaction
        tx = InventoryTransaction(
            inventory_id=inv.id,
            transaction_type="add",
            units=data.available_units,
            reason="Initial inventory entry created",
            performed_by="Staff"
        )
        db.add(tx)
        db.commit()
        db.refresh(inv)
        return inv

    @staticmethod
    def update_inventory(db: Session, inventory_id: int, data: InventoryUpdate) -> Inventory:
        inv = InventoryService.get_inventory(db, inventory_id)

        if data.available_units is not None:
            if data.available_units < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Available units cannot be negative."
                )
            diff = data.available_units - inv.available_units
            inv.available_units = data.available_units
            tx = InventoryTransaction(
                inventory_id=inv.id,
                transaction_type="adjust",
                units=abs(diff),
                reason=f"Stock adjusted by {diff} units (new available: {inv.available_units})"
            )
            db.add(tx)

        if data.reserved_units is not None:
            if data.reserved_units < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reserved units cannot be negative."
                )
            inv.reserved_units = data.reserved_units

        if data.verification_status is not None:
            inv.verification_status = data.verification_status
        if data.expiry_date is not None:
            inv.expiry_date = data.expiry_date
        if data.batch_number is not None:
            inv.batch_number = data.batch_number

        inv.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(inv)
        return inv

    @staticmethod
    def reserve_units(db: Session, inventory_id: int, op: StockOperation) -> Inventory:
        inv = InventoryService.get_inventory(db, inventory_id)

        # Verification: cannot reserve expired units
        if inv.is_expired:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot reserve expired blood inventory. Expired on {inv.expiry_date}."
            )

        if inv.verification_status != "verified":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot reserve unverified or quarantined inventory (status: {inv.verification_status})."
            )

        if inv.available_units < op.units:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient available units. Requested {op.units}, but only {inv.available_units} eligible."
            )

        inv.available_units -= op.units
        inv.reserved_units += op.units
        inv.updated_at = datetime.now(timezone.utc)

        tx = InventoryTransaction(
            inventory_id=inv.id,
            transaction_type="reserve",
            units=op.units,
            reason=op.reason or "Units reserved for emergency coordination",
            performed_by=op.performed_by or "Staff"
        )
        db.add(tx)
        db.commit()
        db.refresh(inv)
        return inv

    @staticmethod
    def release_units(db: Session, inventory_id: int, op: StockOperation) -> Inventory:
        inv = InventoryService.get_inventory(db, inventory_id)

        if inv.reserved_units < op.units:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot release {op.units} units; only {inv.reserved_units} units currently reserved."
            )

        inv.reserved_units -= op.units
        inv.available_units += op.units
        inv.updated_at = datetime.now(timezone.utc)

        tx = InventoryTransaction(
            inventory_id=inv.id,
            transaction_type="release",
            units=op.units,
            reason=op.reason or "Reserved stock released back to available",
            performed_by=op.performed_by or "Staff"
        )
        db.add(tx)
        db.commit()
        db.refresh(inv)
        return inv

    @staticmethod
    def get_inventory_summary(db: Session, facility_id: Optional[int] = None) -> Dict[str, Any]:
        query = db.query(Inventory)
        if facility_id:
            query = query.filter(Inventory.facility_id == facility_id)

        all_inv = query.all()
        today = date.today()
        near_expiry_threshold = today + timedelta(days=7)

        total_available = 0
        total_reserved = 0
        total_expired = 0
        near_expiry_units = 0

        by_blood_group: Dict[str, int] = {}
        by_component: Dict[str, int] = {}

        for item in all_inv:
            is_exp = item.expiry_date < today
            if is_exp:
                total_expired += item.available_units + item.reserved_units
            else:
                total_available += item.available_units
                total_reserved += item.reserved_units

                if item.expiry_date <= near_expiry_threshold:
                    near_expiry_units += item.available_units

                bg = item.blood_group
                by_blood_group[bg] = by_blood_group.get(bg, 0) + item.available_units

                comp = item.component
                by_component[comp] = by_component.get(comp, 0) + item.available_units

        # Low stock alerts (< 10 units for any blood group)
        low_stock_groups = [
            {"blood_group": bg, "units": units}
            for bg, units in by_blood_group.items()
            if units < 10
        ]

        return {
            "facility_id": facility_id,
            "total_available_units": total_available,
            "total_reserved_units": total_reserved,
            "total_expired_units": total_expired,
            "near_expiry_units": near_expiry_units,
            "by_blood_group": by_blood_group,
            "by_component": by_component,
            "low_stock_alerts": low_stock_groups
        }
