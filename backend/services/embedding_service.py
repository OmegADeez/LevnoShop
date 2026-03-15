import numpy as np
from PIL import Image


class EmbeddingService:
    """CLIP-based image embedding service for product matching."""

    _model = None
    MODEL_NAME = "clip-ViT-B-32"
    EMBEDDING_DIM = 512

    @classmethod
    def load_model(cls):
        """Load the CLIP model. Downloads on first run (~600MB)."""
        if cls._model is None:
            from sentence_transformers import SentenceTransformer
            cls._model = SentenceTransformer(cls.MODEL_NAME)
            print(f"Loaded CLIP model: {cls.MODEL_NAME}")
        return cls._model

    @classmethod
    def generate_embedding(cls, image_path: str) -> np.ndarray:
        """Generate a normalized 512-dim embedding for an image."""
        model = cls.load_model()
        image = Image.open(image_path).convert("RGB")
        embedding = model.encode(image)
        # L2 normalize so cosine similarity = dot product
        norm = np.linalg.norm(embedding)
        if norm > 0:
            embedding = embedding / norm
        return embedding.astype(np.float32)

    @staticmethod
    def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
        """Compute cosine similarity between two L2-normalized vectors."""
        return float(np.dot(a, b))

    @classmethod
    def find_top_matches(
        cls,
        query_embedding: np.ndarray,
        product_embeddings: list[tuple[int, np.ndarray]],
        top_k: int = 5,
        threshold: float = 0.5,
    ) -> list[tuple[int, float]]:
        """
        Find the top-K most similar products.

        Args:
            query_embedding: The query image embedding (L2-normalized).
            product_embeddings: List of (product_id, embedding) tuples.
            top_k: Number of top matches to return.
            threshold: Minimum similarity score to include.

        Returns:
            List of (product_id, similarity_score) tuples, sorted by score descending.
        """
        scores = []
        for product_id, emb in product_embeddings:
            sim = cls.cosine_similarity(query_embedding, emb)
            if sim >= threshold:
                scores.append((product_id, sim))
        scores.sort(key=lambda x: x[1], reverse=True)
        return scores[:top_k]


# Serialization helpers for SQLite BLOB storage
def serialize_embedding(emb: np.ndarray) -> bytes:
    """Convert numpy embedding to bytes for SQLite storage."""
    return emb.astype(np.float32).tobytes()


def deserialize_embedding(blob: bytes) -> np.ndarray:
    """Convert bytes from SQLite back to numpy embedding."""
    return np.frombuffer(blob, dtype=np.float32).copy()
