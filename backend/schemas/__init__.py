from backend.schemas.facility import FacilityBase, FacilityCreate, FacilityResponse
from backend.schemas.inventory import (
    InventoryBase, InventoryCreate, InventoryUpdate, StockOperation, InventoryResponse,
    VALID_BLOOD_GROUPS, VALID_COMPONENTS
)
from backend.schemas.emergency import (
    EmergencyRequestCreate, EmergencyRequestStatusUpdate, EmergencyRequestResponse,
    EmergencyRequestCreateResponse, StatusHistoryItem, VALID_URGENCIES, VALID_STATUSES
)
from backend.schemas.compatibility import (
    CompatibilityCheckRequest, CompatibilityCheckResponse, CompatibleDonorGroup, CLINICAL_DISCLAIMER
)
from backend.schemas.ai import (
    DemandPredictionResponse, ShortagePredictionResponse, ExpiryRiskResponse,
    SourceRecommendationRequest, SourceRecommendationResponse, RecommendedSource
)

__all__ = [
    "FacilityBase", "FacilityCreate", "FacilityResponse",
    "InventoryBase", "InventoryCreate", "InventoryUpdate", "StockOperation", "InventoryResponse",
    "VALID_BLOOD_GROUPS", "VALID_COMPONENTS",
    "EmergencyRequestCreate", "EmergencyRequestStatusUpdate", "EmergencyRequestResponse",
    "EmergencyRequestCreateResponse", "StatusHistoryItem", "VALID_URGENCIES", "VALID_STATUSES",
    "CompatibilityCheckRequest", "CompatibilityCheckResponse", "CompatibleDonorGroup", "CLINICAL_DISCLAIMER",
    "DemandPredictionResponse", "ShortagePredictionResponse", "ExpiryRiskResponse",
    "SourceRecommendationRequest", "SourceRecommendationResponse", "RecommendedSource"
]
