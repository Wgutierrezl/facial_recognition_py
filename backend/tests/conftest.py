import atexit
import os
import shutil
import tempfile

# Deterministic, local-only configuration for every test. Nothing reaches AWS.
os.environ.setdefault("JWT_SECRET_KEY", "test-secret")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("REKOGNITION_COLLECTION_ID", "test_collection")

# Registration photos always go to a scratch directory, never to backend/data,
# whatever the shell environment says.
_photo_dir = tempfile.mkdtemp(prefix="facil-rekognition-test-photos-")
atexit.register(shutil.rmtree, _photo_dir, ignore_errors=True)
os.environ["PHOTO_STORAGE_DIR"] = _photo_dir
os.environ["PHOTO_STORAGE"] = "local"
