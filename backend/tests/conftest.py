import os

# Deterministic, local-only configuration for every test. Nothing reaches AWS.
os.environ.setdefault("JWT_SECRET_KEY", "test-secret")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("REKOGNITION_COLLECTION_ID", "test_collection")
