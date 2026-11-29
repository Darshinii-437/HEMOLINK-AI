import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.database.database import init_db
from backend.database.seed_data import seed_database
from backend.routes import (
    blood_router,
    emergency_router,
    compatibility_router,
    hospitals_router,
    ai_router,
    auth_router,
    donors_router,
    camps_router,
    organs_router,
    verification_router
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure database tables are created and demo seed data loaded
    init_db()
    seed_database()
    yield
    # Shutdown logic if any

app = FastAPI(
    title="HEMO LINK API",
    description=(
        "AI-Powered Emergency Blood & Organ Coordination Platform API. "
        "Provides real-time coordination decision support, compatibility checks, "
        "and inventory monitoring."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Configuration for local frontend Vite dev server
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health endpoint
@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "HEMO LINK API",
        "version": "1.0.0",
        "environment": "production",
        "database": "sqlite_ready",
        "mode": "live_coordination"
    }

# Register all modular routers under /api
app.include_router(blood_router, prefix="/api")
app.include_router(emergency_router, prefix="/api")
app.include_router(compatibility_router, prefix="/api")
app.include_router(hospitals_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(donors_router, prefix="/api")
app.include_router(camps_router, prefix="/api")
app.include_router(organs_router, prefix="/api")
app.include_router(verification_router, prefix="/api")

# Global Exception Handler to safeguard sensitive internal errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log exception for server developer without exposing internal stack to client
    import traceback
    traceback.print_exc()
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "InternalServerError",
            "message": "An unexpected error occurred processing your request. Please check server logs.",
            "path": request.url.path
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
