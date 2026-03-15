import time
import uuid
from fastapi import APIRouter, Depends, UploadFile, File, Query
from typing import Optional
import aiosqlite
import aiofiles

from database import get_db
from models import ProductResponse, MatchCandidate, MatchResultResponse
from services.image_service import get_image_url
from services.embedding_service import (
    EmbeddingService,
    deserialize_embedding,
)
from config import settings

router = APIRouter()


@router.post("/match", response_model=MatchResultResponse)
async def match_product(
    image: UploadFile = File(...),
    top_k: int = Query(5, ge=1, le=20),
    threshold: float = Query(0.3, ge=0.0, le=1.0),
    db: aiosqlite.Connection = Depends(get_db),
):
    """
    Match an uploaded photo against the product inventory.

    Takes a photo and returns the top-K most similar products
    based on CLIP embedding cosine similarity.
    """
    start_time = time.time()

    # Save query image temporarily
    query_id = str(uuid.uuid4())
    ext = ".jpg"
    if image.filename:
        import os
        _, ext = os.path.splitext(image.filename)
        if ext.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            ext = ".jpg"
    query_filename = f"query_{query_id}{ext}"
    query_path = settings.upload_dir / query_filename

    async with aiofiles.open(query_path, "wb") as f:
        content = await image.read()
        await f.write(content)

    try:
        # Generate embedding for query image
        query_embedding = EmbeddingService.generate_embedding(str(query_path))

        # Load all product embeddings from database
        cursor = await db.execute(
            "SELECT id, name, description, category, quantity, shelf_location, "
            "image_filename, embedding, embedding_status, created_at, updated_at "
            "FROM products WHERE embedding_status = 'ready' AND embedding IS NOT NULL"
        )
        rows = await cursor.fetchall()

        product_embeddings = []
        product_map = {}
        for row in rows:
            product_id = row["id"]
            emb = deserialize_embedding(row["embedding"])
            product_embeddings.append((product_id, emb))
            product_map[product_id] = row

        # Find top matches
        matches = EmbeddingService.find_top_matches(
            query_embedding, product_embeddings, top_k=top_k, threshold=threshold
        )

        # Build response
        candidates = []
        for rank, (product_id, score) in enumerate(matches, 1):
            row = product_map[product_id]
            product = ProductResponse(
                id=row["id"],
                name=row["name"],
                description=row["description"],
                category=row["category"],
                quantity=row["quantity"] or 0,
                shelf_location=row["shelf_location"],
                image_url=get_image_url(row["image_filename"]),
                embedding_status=row["embedding_status"],
                created_at=str(row["created_at"]),
                updated_at=str(row["updated_at"]),
            )
            candidates.append(MatchCandidate(
                product=product,
                similarity_score=round(score, 4),
                rank=rank,
            ))

        elapsed_ms = (time.time() - start_time) * 1000

        # Log match to history
        if candidates:
            top_match = candidates[0]
            await db.execute(
                """
                INSERT INTO match_history
                    (query_image_filename, matched_product_id, similarity_score)
                VALUES (?, ?, ?)
                """,
                (query_filename, top_match.product.id, top_match.similarity_score),
            )
            await db.commit()

        return MatchResultResponse(
            query_image_id=query_id,
            candidates=candidates,
            match_time_ms=round(elapsed_ms, 2),
            total_products_searched=len(product_embeddings),
        )

    finally:
        # Clean up query image (optional: keep for debugging)
        import os
        if os.path.exists(query_path):
            os.remove(query_path)
