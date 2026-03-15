from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager

from config import settings
from database import init_db, migrate_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup: initialize database
    await init_db()
    await migrate_db()

    # Preload CLIP model in background (don't block startup)
    print("Loading CLIP embedding model (this may take a moment on first run)...")
    try:
        from services.embedding_service import EmbeddingService
        EmbeddingService.load_model()
        print("CLIP model loaded successfully!")
    except Exception as e:
        print(f"Warning: Could not load CLIP model: {e}")
        print("Product matching will not work until the model is loaded.")

    yield
    # Shutdown: nothing to clean up for now


app = FastAPI(
    title="LevnoShop API",
    description="AI-powered product recognition and inventory management for LevnoShop",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS - allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded images as static files
app.mount("/uploads", StaticFiles(directory=str(settings.upload_dir)), name="uploads")

# Include routers
from routers import health, inventory, matching

app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(inventory.router, prefix="/api/v1", tags=["inventory"])
app.include_router(matching.router, prefix="/api/v1", tags=["matching"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
