import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Base directory (backend/)
BASE_DIR = Path(__file__).resolve().parent

class Settings:
    DB_PATH: str = os.getenv("DB_PATH", "data/products.db")
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")
    MAX_IMAGE_SIZE: int = int(os.getenv("MAX_IMAGE_SIZE", "1024"))  # max dimension in px
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    @property
    def db_path(self) -> Path:
        return BASE_DIR / self.DB_PATH

    @property
    def upload_dir(self) -> Path:
        return BASE_DIR / self.UPLOAD_DIR

settings = Settings()

# Ensure directories exist
settings.db_path.parent.mkdir(parents=True, exist_ok=True)
settings.upload_dir.mkdir(parents=True, exist_ok=True)
