from fastapi import APIRouter, Depends
import aiosqlite
from database import get_db
from models import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check(db: aiosqlite.Connection = Depends(get_db)):
    """Check API health status."""
    # Count products
    cursor = await db.execute("SELECT COUNT(*) FROM products")
    row = await cursor.fetchone()
    product_count = row[0] if row else 0

    # Check if embedding model is loaded
    try:
        from services.embedding_service import EmbeddingService
        model_loaded = EmbeddingService._model is not None
    except Exception:
        model_loaded = False

    return HealthResponse(
        status="healthy",
        version="1.0.0",
        product_count=product_count,
        embedding_model_loaded=model_loaded,
    )
