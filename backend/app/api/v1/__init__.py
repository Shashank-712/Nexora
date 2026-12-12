
from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    documents,
    health,
    intelligence,
    projects,
    requirement_review,
    requirements,
    workspaces,
)
from app.api.v1.endpoints.document_processing import (
    router as document_processing_router,
)

from app.api.v1.endpoints import (
    auth,
    documents,
    health,
    intelligence,
    improvement,
    projects,
    requirement_review,
    requirements,
    workspaces,
)

api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(workspaces.router)
api_router.include_router(projects.router)
api_router.include_router(documents.router)
api_router.include_router(document_processing_router)
api_router.include_router(requirements.router)
api_router.include_router(requirement_review.router)
api_router.include_router(intelligence.router)
api_router.include_router(improvement.router)
