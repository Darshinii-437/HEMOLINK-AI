import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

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

# CORS Configuration for local frontend Vite dev server + optional deployed origins
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]
extra_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
allowed_origins.extend(extra_origins)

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

# Serve built React frontend in single-container production deployments (e.g. Cloud Run)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    resolved_dist = FRONTEND_DIST.resolve()
    index_file = FRONTEND_DIST / "index.html"

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        if full_path:
            candidate = (FRONTEND_DIST / full_path).resolve()
            if candidate.is_relative_to(resolved_dist) and candidate.is_file():
                return FileResponse(str(candidate))
        return FileResponse(str(index_file))


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "127.0.0.1")
    uvicorn.run("backend.main:app", host=host, port=port, reload=True)
