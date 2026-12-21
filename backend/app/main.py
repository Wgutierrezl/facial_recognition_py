"""ASGI entry point: ``uvicorn app.main:app``."""

from dotenv import load_dotenv

from app.adapters.inbound.http.api import create_api
from app.config.container import Container
from app.config.settings import get_settings

# Export .env values to os.environ so boto3 also sees AWS_* credentials.
load_dotenv()

settings = get_settings()
app = create_api(Container(settings), settings.cors_origin_list)
