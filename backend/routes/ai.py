from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.schemas.ai import (
    DemandPredictionResponse, ShortagePredictionResponse, ExpiryRiskResponse,
    SourceRecommendationRequest, SourceRecommendationResponse
)
from backend.ai.demand_prediction import predict_demand
from backend.ai.shortage_prediction import evaluate_shortage_risk
from backend.ai.expiry_risk import evaluate_expiry_risk
from backend.ai.source_recommendation import recommend_sources

router = APIRouter(prefix="/ai", tags=["AI & Predictive Intelligence"])

@router.get("/demand", response_model=DemandPredictionResponse)
def get_demand_forecast(
    horizon: int = Query(7, description="Forecast horizon in days (7, 14, 30)"),
    component: str = Query("RBC", description="Blood component (e.g. RBC, Platelets)"),
    db: Session = Depends(get_db)
):
    """
    Blood demand projection.
    Uses historical demand weighted averages with statistical confidence intervals across blood groups.
    """
    return predict_demand(db=db, horizon_days=horizon, component_filter=component)

@router.get("/shortage", response_model=ShortagePredictionResponse)
def get_shortage_risk(
    horizon: int = Query(7, description="Evaluation window in days"),
    component: str = Query("RBC", description="Blood component"),
    facility_id: Optional[int] = Query(None, description="Optional facility scope"),
    db: Session = Depends(get_db)
):
    """
    Shortage risk assessment comparing eligible inventory against projected consumption.
    Stratifies into Critical, High, Moderate, and Low risk tiers with transparent explanations.
    """
    return evaluate_shortage_risk(
        db=db,
        horizon_days=horizon,
        component_filter=component,
        facility_id=facility_id
    )

@router.get("/expiry", response_model=ExpiryRiskResponse)
def get_expiry_analysis(
    facility_id: Optional[int] = Query(None, description="Optional facility filter"),
    db: Session = Depends(get_db)
):
    """
    Deterministic shelf-life risk analysis.
    Identifies expired inventory and provides tiered warnings for critical (<3d) and urgent (<7d) stock.
    """
    return evaluate_expiry_risk(db=db, facility_id=facility_id)

@router.post("/recommend-source", response_model=SourceRecommendationResponse)
def recommend_emergency_source(
    req: SourceRecommendationRequest,
    db: Session = Depends(get_db)
):
    """
    Multi-factor potential source recommendation for emergency blood requests.
    Ranks sources by ABO/Rh compatibility, eligible unreserved units, shelf-life, and proximity.
    """
    return recommend_sources(db=db, req=req)
