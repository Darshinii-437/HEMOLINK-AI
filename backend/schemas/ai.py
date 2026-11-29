from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import date

SYNTHETIC_DATA_DISCLAIMER = (
    "DEMO / SYNTHETIC DATA NOTICE: Predictive outputs, historical trends, and risk scores are calculated using "
    "a synthetic demonstration baseline generated for college project evaluation. They are designed for operational "
    "decision support demonstration and do not reflect live hospital demand or clinical patient records."
)

class DemandForecastItem(BaseModel):
    blood_group: str
    component: str
    historical_weekly_avg: float
    predicted_demand_units: int
    trend_direction: str # "increasing", "stable", "decreasing"
    confidence_interval: Dict[str, int]

class DemandPredictionResponse(BaseModel):
    horizon_days: int
    baseline_model: str
    data_source: str
    summary_text: str
    forecast_items: List[DemandForecastItem]
    daily_trend: List[Dict[str, Any]]
    disclaimer: str = SYNTHETIC_DATA_DISCLAIMER

class ShortageRiskItem(BaseModel):
    blood_group: str
    component: str
    eligible_available_units: int
    predicted_demand_units: int
    projected_net_balance: int
    days_of_supply: float
    risk_level: str # "Low", "Moderate", "High", "Critical"
    risk_score: float # 0 to 100
    threshold_explanation: str
    contributing_factors: List[str]

class ShortagePredictionResponse(BaseModel):
    horizon_days: int
    risk_summary: Dict[str, int] # e.g. {"High": 2, "Moderate": 3, "Low": 3}
    items: List[ShortageRiskItem]
    model_description: str
    disclaimer: str = SYNTHETIC_DATA_DISCLAIMER

class ExpiryBatchItem(BaseModel):
    inventory_id: int
    facility_name: str
    facility_type: str
    blood_group: str
    component: str
    available_units: int
    expiry_date: date
    days_until_expiry: int
    category: str # "Expired", "Critical (<3d)", "Urgent (<7d)", "Near-Expiry (<14d)", "Safe (>14d)"
    action_recommendation: str

class ExpiryRiskResponse(BaseModel):
    total_units_evaluated: int
    expired_units: int
    near_expiry_units_7d: int
    near_expiry_units_14d: int
    safe_units: int
    units_by_group: Dict[str, Dict[str, int]]
    urgent_batches: List[ExpiryBatchItem]
    methodology: str
    disclaimer: str = SYNTHETIC_DATA_DISCLAIMER

class RecommendedSource(BaseModel):
    facility_id: int
    facility_name: str
    facility_type: str
    address: str
    city: str
    contact_phone: str
    contact_email: str
    is_verified: bool
    blood_group: str
    is_exact_match: bool
    component: str
    eligible_units_available: int
    days_to_expiry_earliest: int
    estimated_distance_km: Optional[float]
    recommendation_score: float # 0 to 100
    ranking_reasons: List[str]
    confirmation_required: bool = True

class SourceRecommendationRequest(BaseModel):
    blood_group: str
    component: str = "RBC"
    units_required: int = Field(default=1, gt=0)
    urgency: str = Field(default="Urgent")
    requesting_facility_id: Optional[int] = None

class SourceRecommendationResponse(BaseModel):
    requested_blood_group: str
    requested_component: str
    units_required: int
    urgency: str
    sources_found_count: int
    sources: List[RecommendedSource]
    matching_criteria_applied: List[str]
    disclaimer: str = (
        "CONFIRMATION MANDATORY: Availability must be independently verified and reserved directly with the source "
        "facility before dispatch. LIFE-LINK does not automatically transfer or reserve unconfirmed inventory."
    )
