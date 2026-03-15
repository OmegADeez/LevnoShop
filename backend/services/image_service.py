import uuid
import aiofiles
from pathlib import Path
from PIL import Image
from fastapi import UploadFile

from config import settings


async def save_upload(upload_file: UploadFile) -> tuple[str, str]:
    """
    Save an uploaded file with a UUID filename.

    Returns:
        Tuple of (uuid_filename, original_filename)
    """
    # Generate UUID filename preserving extension
    original_name = upload_file.filename or "unknown.jpg"
    ext = Path(original_name).suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp", ".bmp"):
        ext = ".jpg"
    uuid_filename = f"{uuid.uuid4()}{ext}"

    # Save the file
    file_path = settings.upload_dir / uuid_filename
    async with aiofiles.open(file_path, "wb") as f:
        content = await upload_file.read()
        await f.write(content)

    # Resize if needed
    resize_image(file_path, settings.MAX_IMAGE_SIZE)

    return uuid_filename, original_name


def resize_image(file_path: Path, max_size: int = 1024):
    """Resize an image so its largest dimension is max_size pixels."""
    try:
        with Image.open(file_path) as img:
            # Convert to RGB if necessary (handles RGBA, palette, etc.)
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")

            # Only resize if larger than max_size
            w, h = img.size
            if max(w, h) > max_size:
                ratio = max_size / max(w, h)
                new_size = (int(w * ratio), int(h * ratio))
                img = img.resize(new_size, Image.Resampling.LANCZOS)

            # Save back (JPEG for smaller file size)
            if file_path.suffix.lower() in (".jpg", ".jpeg"):
                img.save(file_path, "JPEG", quality=85, optimize=True)
            else:
                img.save(file_path, optimize=True)
    except Exception as e:
        print(f"Warning: Could not resize image {file_path}: {e}")


def delete_image(filename: str):
    """Delete an image file from the uploads directory."""
    file_path = settings.upload_dir / filename
    if file_path.exists():
        file_path.unlink()


def get_image_url(filename: str) -> str:
    """Get the URL path for a stored image."""
    return f"/uploads/{filename}"
