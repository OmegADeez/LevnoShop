from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# --- Request Models ---

class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[str] = Field(None, max_length=100)
    quantity: int = Field(0, ge=0)
    shelf_location: Optional[str] = Field(None, max_length=200)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[str] = Field(None, max_length=100)
    quantity: Optional[int] = Field(None, ge=0)
    shelf_location: Optional[str] = Field(None, max_length=200)


class StockUpdate(BaseModel):
    quantity: int = Field(..., ge=0)


# --- Response Models ---

class ProductResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    quantity: int = 0
    shelf_location: Optional[str] = None
    image_url: str
    embedding_status: str
    created_at: str
    updated_at: str


class PaginatedProductList(BaseModel):
    products: list[ProductResponse]
    total: int
    page: int
    limit: int


class MatchCandidate(BaseModel):
    product: ProductResponse
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    rank: int


class MatchResultResponse(BaseModel):
    query_image_id: str
    candidates: list[MatchCandidate]
    match_time_ms: float
    total_products_searched: int


# --- Health ---

class HealthResponse(BaseModel):
    status: str
    version: str
    product_count: int = 0
    embedding_model_loaded: bool = False
