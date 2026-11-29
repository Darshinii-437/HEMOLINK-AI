from backend.routes.blood import router as blood_router
from backend.routes.emergency import router as emergency_router
from backend.routes.compatibility import router as compatibility_router
from backend.routes.hospitals import router as hospitals_router
from backend.routes.ai import router as ai_router
from backend.routes.auth import router as auth_router
from backend.routes.donors import router as donors_router
from backend.routes.camps import router as camps_router
from backend.routes.organs import router as organs_router
from backend.routes.verification import router as verification_router

__all__ = [
    "blood_router",
    "emergency_router",
    "compatibility_router",
    "hospitals_router",
    "ai_router",
    "auth_router",
    "donors_router",
    "camps_router",
    "organs_router",
    "verification_router",
]
