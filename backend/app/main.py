from fastapi import FastAPI

from app.api.v1 import api_router
from app.core.config import settings

app = FastAPI(
    title=f"{settings.APP_NAME} API",
    description="AI Requirements Intelligence Platform",
    version="0.1.0",
    debug=settings.DEBUG,
)

app.include_router(api_router, prefix="/api/v1")