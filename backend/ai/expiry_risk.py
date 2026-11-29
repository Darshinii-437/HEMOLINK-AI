from datetime import date
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from backend.models.inventory import Inventory
from backend.models.facility import Facility
from backend.schemas.ai import ExpiryRiskResponse, ExpiryBatchItem, SYNTHETIC_DATA_DISCLAIMER

def evaluate_expiry_risk(
    db: Session,
    facility_id: Optional[int] = None
) -> ExpiryRiskResponse:
    today = date.today()

    query = db.query(Inventory).join(Facility, Inventory.facility_id == Facility.id)
    if facility_id:
        query = query.filter(Inventory.facility_id == facility_id)

    all_items = query.order_by(Inventory.expiry_date.asc()).all()

    total_evaluated = 0
    expired_count = 0
    near_7d = 0
    near_14d = 0
    safe_count = 0

    group_breakdown: Dict[str, Dict[str, int]] = {}
    urgent_batches: List[ExpiryBatchItem] = []

    for item in all_items:
        units = item.available_units + item.reserved_units
        total_evaluated += units
        days_left = (item.expiry_date - today).days

        bg = item.blood_group
        if bg not in group_breakdown:
            group_breakdown[bg] = {"expired": 0, "near_expiry": 0, "safe": 0}

        category = ""
        action = ""

        if days_left < 0:
            category = "Expired"
            expired_count += units
            group_breakdown[bg]["expired"] += units
            action = "Biohazard quarantine: Remove from active matching inventory immediately."
        elif days_left <= 3:
            category = "Critical (<3d)"
            near_7d += units
            group_breakdown[bg]["near_expiry"] += units
            action = "Immediate priority: Expedite to high-trauma surgical center or transfusion ward."
        elif days_left <= 7:
            category = "Urgent (<7d)"
            near_7d += units
            group_breakdown[bg]["near_expiry"] += units
            action = "Near-expiry warning: Recommend cross-facility transfer or planned scheduled surgeries."
        elif days_left <= 14:
            category = "Near-Expiry (<14d)"
            near_14d += units
            group_breakdown[bg]["near_expiry"] += units
            action = "Monitor stock turnover: First-Expired-First-Out (FEFO) dispensing."
        else:
            category = "Safe (>14d)"
            safe_count += units
            group_breakdown[bg]["safe"] += units
            action = "Stable shelf life."

        if days_left <= 14: # Highlight in urgent batches list
            urgent_batches.append(ExpiryBatchItem(
                inventory_id=item.id,
                facility_name=item.facility.name if item.facility else "Unknown Facility",
                facility_type=item.facility.facility_type if item.facility else "hospital",
                blood_group=item.blood_group,
                component=item.component,
                available_units=item.available_units,
                expiry_date=item.expiry_date,
                days_until_expiry=days_left,
                category=category,
                action_recommendation=action
            ))

    methodology = (
        "Deterministic shelf-life stratification based on standard blood component stability guidelines "
        "(FEFO principle). Expired units are unconditionally excluded from matching eligibility."
    )

    return ExpiryRiskResponse(
        total_units_evaluated=total_evaluated,
        expired_units=expired_count,
        near_expiry_units_7d=near_7d,
        near_expiry_units_14d=near_14d,
        safe_units=safe_count,
        units_by_group=group_breakdown,
        urgent_batches=urgent_batches,
        methodology=methodology,
        disclaimer=SYNTHETIC_DATA_DISCLAIMER
    )
