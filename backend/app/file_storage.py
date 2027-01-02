"""Local filesystem storage for uploaded IVP documents."""
import os
import shutil
import uuid
from typing import Optional
from app.config import settings


def ensure_upload_dir():
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def save_file(file_content: bytes, original_filename: str, app_id: str, field_name: str) -> str:
    """
    Save an uploaded file to the local filesystem.
    Returns the stored file path (relative to UPLOAD_DIR).
    """
    ensure_upload_dir()
    # Create per-application directory: uploads/{app_id}/{field_name}/
    app_dir = os.path.join(settings.UPLOAD_DIR, str(app_id), field_name)
    os.makedirs(app_dir, exist_ok=True)

    # Sanitize filename and make unique
    safe_name = "".join(c for c in original_filename if c.isalnum() or c in "._-") or "file"
    unique_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
    dest_path = os.path.join(app_dir, unique_name)

    with open(dest_path, "wb") as f:
        f.write(file_content)

    # Return path relative to uploads root for storage in JSON
    rel_path = os.path.relpath(dest_path, settings.UPLOAD_DIR)
    return rel_path


def get_file_path(relative_path: str) -> str:
    """Return absolute filesystem path for a stored relative path."""
    return os.path.join(settings.UPLOAD_DIR, relative_path)


def delete_file(relative_path: str) -> bool:
    """Delete a stored file. Returns True if deleted or didn't exist."""
    abs_path = get_file_path(relative_path)
    try:
        if os.path.exists(abs_path):
            os.remove(abs_path)
            return True
        return False
    except Exception:
        return False
