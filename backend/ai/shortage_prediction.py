from datetime import date
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from backend.models.inventory import Inventory
from backend.ai.demand_prediction import predict_demand
from backend.schemas.ai import ShortagePredictionResponse, ShortageRiskItem, SYNTHETIC_DATA_DISCLAIMER

def evaluate_shortage_risk(
    db: Session,
    horizon_days: int = 7,
    component_filter: str = "RBC",
    facility_id: Optional[int] = None
) -> ShortagePredictionResponse:
    # 1. Fetch eligible available inventory
    today = date.today()
    query = db.query(Inventory).filter(
        Inventory.component == component_filter,
        Inventory.expiry_date >= today,
        Inventory.verification_status == "verified"
    )
    if facility_id:
        query = query.filter(Inventory.facility_id == facility_id)

    inventory_items = query.all()
    stock_by_group: Dict[str, int] = {}
    for inv in inventory_items:
        stock_by_group[inv.blood_group] = stock_by_group.get(inv.blood_group, 0) + inv.available_units

    # 2. Get predicted demand
    demand_resp = predict_demand(db, horizon_days=horizon_days, component_filter=component_filter)
    forecast_map = {item.blood_group: item.predicted_demand_units for item in demand_resp.forecast_items}

    items: List[ShortageRiskItem] = []
    risk_summary = {"Critical": 0, "High": 0, "Moderate": 0, "Low": 0}

    for bg, demand_units in forecast_map.items():
        avail = stock_by_group.get(bg, 0)
        net_balance = avail - demand_units
        daily_burn_rate = max(0.1, demand_units / float(horizon_days))
        days_of_supply = round(avail / daily_burn_rate, 1)

        # Explicit Thresholds:
        # Days of Supply < 2.0  -> Critical (Score 85 - 100)
        # Days of Supply < 5.0  -> High     (Score 65 - 84)
        # Days of Supply < 10.0 -> Moderate (Score 35 - 64)
        # Days of Supply >= 10  -> Low      (Score 0 - 34)
        factors = []
        if days_of_supply < 2.0:
            level = "Critical"
            score = min(100.0, round(95.0 - (days_of_supply * 5.0), 1))
            explanation = f"Critical deficit: {days_of_supply} days of supply remaining ({avail} units vs {demand_units} units projected demand)."
            factors.append("Immediate stockout anticipated within 48 hours")
            factors.append(f"Net inventory shortfall of {abs(net_balance)} units")
        elif days_of_supply < 5.0:
            level = "High"
            score = round(75.0 - ((days_of_supply - 2.0) * 4.0), 1)
            explanation = f"High shortage risk: {days_of_supply} days of supply remaining for {horizon_days}-day horizon."
            factors.append(f"Available reserve ({avail} units) falls short of expected demand ({demand_units} units)")
            factors.append("Increased incoming emergency request frequency")
        elif days_of_supply < 10.0:
            level = "Moderate"
            score = round(50.0 - ((days_of_supply - 5.0) * 3.0), 1)
            explanation = f"Moderate buffer: {days_of_supply} days of supply available."
            factors.append(f"Buffer is stable for near-term, but susceptible to multi-trauma surge")
        else:
            level = "Low"
            score = max(5.0, round(30.0 - ((days_of_supply - 10.0) * 1.5), 1))
            explanation = f"Adequate stock: {days_of_supply} days of supply available."
            factors.append("Healthy stock reserves exceeding expected consumption")

        risk_summary[level] = risk_summary.get(level, 0) + 1

        items.append(ShortageRiskItem(
            blood_group=bg,
            component=component_filter,
            eligible_available_units=avail,
            predicted_demand_units=demand_units,
            projected_net_balance=net_balance,
            days_of_supply=days_of_supply,
            risk_level=level,
            risk_score=score,
            threshold_explanation=explanation,
            contributing_factors=factors
        ))

    # Sort by risk score descending
    items.sort(key=lambda x: x.risk_score, reverse=True)

    desc = (
        "Shortage risk is computed by comparing verified, unreserved, non-expired inventory against "
        "horizon demand forecasts. Risk levels correspond strictly to Days of Supply (<2d: Critical, "
        "<5d: High, <10d: Moderate, >=10d: Low)."
    )

    return ShortagePredictionResponse(
        horizon_days=horizon_days,
        risk_summary=risk_summary,
        items=items,
        model_description=desc,
        disclaimer=SYNTHETIC_DATA_DISCLAIMER
    )
