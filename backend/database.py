import aiosqlite
from config import settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    image_filename TEXT NOT NULL,
    image_original_name TEXT,
    quantity INTEGER DEFAULT 0,
    shelf_location TEXT,
    embedding BLOB,
    embedding_status TEXT DEFAULT 'pending'
        CHECK(embedding_status IN ('pending', 'ready', 'failed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_embedding_status ON products(embedding_status);

CREATE TABLE IF NOT EXISTS match_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query_image_filename TEXT NOT NULL,
    matched_product_id INTEGER,
    similarity_score REAL,
    verified_by_claude BOOLEAN DEFAULT FALSE,
    claude_confidence REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (matched_product_id) REFERENCES products(id)
        ON DELETE SET NULL
);
"""


async def init_db():
    """Initialize the database with schema."""
    async with aiosqlite.connect(str(settings.db_path)) as db:
        await db.executescript(SCHEMA)
        await db.commit()
    print(f"Database initialized at {settings.db_path}")


async def migrate_db():
    """Run schema migrations for existing databases."""
    async with aiosqlite.connect(str(settings.db_path)) as db:
        cursor = await db.execute("PRAGMA table_info(products)")
        columns = [row[1] for row in await cursor.fetchall()]

        if "quantity" not in columns:
            await db.execute("ALTER TABLE products ADD COLUMN quantity INTEGER DEFAULT 0")
        if "shelf_location" not in columns:
            await db.execute("ALTER TABLE products ADD COLUMN shelf_location TEXT")

        await db.commit()
    print("Database migration complete")


async def get_db():
    """Async generator yielding a database connection."""
    db = await aiosqlite.connect(str(settings.db_path))
    db.row_factory = aiosqlite.Row
    try:
        yield db
    finally:
        await db.close()
