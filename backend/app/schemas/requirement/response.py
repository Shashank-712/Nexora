
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RequirementResponse(BaseModel):
    id: int
    project_id: int
    document_id: int
    requirement_key: str
    title: str
    description: str
    requirement_type: str
    priority: str
    confidence_score: float | None
    review_status: str
    source_page: int | None
    source_text: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
