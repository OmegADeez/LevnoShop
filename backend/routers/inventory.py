from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from typing import Optional
import aiosqlite

from database import get_db
from models import ProductResponse, PaginatedProductList, StockUpdate
from services.image_service import save_upload, delete_image, get_image_url
from services.embedding_service import EmbeddingService, serialize_embedding

router = APIRouter()


def row_to_product(row: aiosqlite.Row) -> ProductResponse:
    """Convert a database row to a ProductResponse."""
    return ProductResponse(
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


@router.post("/products", response_model=ProductResponse, status_code=201)
async def create_product(
    name: str = Form(...),
    description: Optional[str] = Form(None),
    category: Optional[str] = Form(None),
    quantity: int = Form(0),
    shelf_location: Optional[str] = Form(None),
    image: UploadFile = File(...),
    db: aiosqlite.Connection = Depends(get_db),
):
    """Add a new product to the inventory with an image."""
    # Save the uploaded image
    uuid_filename, original_name = await save_upload(image)

    # Generate CLIP embedding
    embedding_status = "pending"
    embedding_blob = None
    try:
        from config import settings
        image_path = str(settings.upload_dir / uuid_filename)
        embedding = EmbeddingService.generate_embedding(image_path)
        embedding_blob = serialize_embedding(embedding)
        embedding_status = "ready"
    except Exception as e:
        print(f"Warning: Could not generate embedding: {e}")
        embedding_status = "failed"

    # Insert into database
    cursor = await db.execute(
        """
        INSERT INTO products (name, description, category, quantity, shelf_location, image_filename, image_original_name, embedding, embedding_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (name, description, category, quantity, shelf_location, uuid_filename, original_name, embedding_blob, embedding_status),
    )
    await db.commit()
    product_id = cursor.lastrowid

    # Fetch and return the created product
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = await cursor.fetchone()
    return row_to_product(row)


@router.get("/products", response_model=PaginatedProductList)
async def list_products(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None),
    db: aiosqlite.Connection = Depends(get_db),
):
    """List all products with pagination."""
    offset = (page - 1) * limit

    # Build query with optional category filter
    where_clause = ""
    params: list = []
    if category:
        where_clause = "WHERE category = ?"
        params.append(category)

    # Get total count
    cursor = await db.execute(f"SELECT COUNT(*) FROM products {where_clause}", params)
    total = (await cursor.fetchone())[0]

    # Get paginated results
    cursor = await db.execute(
        f"SELECT * FROM products {where_clause} ORDER BY created_at DESC LIMIT ? OFFSET ?",
        params + [limit, offset],
    )
    rows = await cursor.fetchall()
    products = [row_to_product(row) for row in rows]

    return PaginatedProductList(
        products=products,
        total=total,
        page=page,
        limit=limit,
    )


@router.get("/products/{product_id}", response_model=ProductResponse)
async def get_product(
    product_id: int,
    db: aiosqlite.Connection = Depends(get_db),
):
    """Get a single product by ID."""
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    return row_to_product(row)


@router.put("/products/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    category: Optional[str] = Form(None),
    quantity: Optional[int] = Form(None),
    shelf_location: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: aiosqlite.Connection = Depends(get_db),
):
    """Update a product. Only provided fields are updated."""
    # Check product exists
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    existing = await cursor.fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")

    # Build update fields
    updates = []
    values = []

    if name is not None:
        updates.append("name = ?")
        values.append(name)
    if description is not None:
        updates.append("description = ?")
        values.append(description)
    if category is not None:
        updates.append("category = ?")
        values.append(category)
    if quantity is not None:
        updates.append("quantity = ?")
        values.append(quantity)
    if shelf_location is not None:
        updates.append("shelf_location = ?")
        values.append(shelf_location)

    # Handle image update
    if image is not None:
        # Delete old image
        delete_image(existing["image_filename"])

        # Save new image
        uuid_filename, original_name = await save_upload(image)
        updates.append("image_filename = ?")
        values.append(uuid_filename)
        updates.append("image_original_name = ?")
        values.append(original_name)

        # Regenerate embedding
        try:
            from config import settings
            image_path = str(settings.upload_dir / uuid_filename)
            embedding = EmbeddingService.generate_embedding(image_path)
            embedding_blob = serialize_embedding(embedding)
            updates.append("embedding = ?")
            values.append(embedding_blob)
            updates.append("embedding_status = ?")
            values.append("ready")
        except Exception as e:
            print(f"Warning: Could not regenerate embedding: {e}")
            updates.append("embedding_status = ?")
            values.append("failed")

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    updates.append("updated_at = CURRENT_TIMESTAMP")
    values.append(product_id)

    await db.execute(
        f"UPDATE products SET {', '.join(updates)} WHERE id = ?",
        values,
    )
    await db.commit()

    # Return updated product
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = await cursor.fetchone()
    return row_to_product(row)


@router.delete("/products/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: aiosqlite.Connection = Depends(get_db),
):
    """Delete a product and its image."""
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    existing = await cursor.fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")

    # Delete image file
    delete_image(existing["image_filename"])

    # Delete from database
    await db.execute("DELETE FROM products WHERE id = ?", (product_id,))
    await db.commit()


@router.patch("/products/{product_id}/stock", response_model=ProductResponse)
async def update_stock(
    product_id: int,
    stock: StockUpdate,
    db: aiosqlite.Connection = Depends(get_db),
):
    """Quick-update product stock quantity."""
    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    existing = await cursor.fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")

    await db.execute(
        "UPDATE products SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (stock.quantity, product_id),
    )
    await db.commit()

    cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = await cursor.fetchone()
    return row_to_product(row)
