from pydantic import BaseModel, Field


class RequirementUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=5, max_length=255)
    description: str | None = Field(default=None, min_length=10, max_length=5000)
    requirement_type: str | None = None
    priority: str | None = None


class RequirementReview(BaseModel):
    review_status: str