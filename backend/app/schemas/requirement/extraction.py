
from typing import Literal

from pydantic import BaseModel, Field


class ExtractedRequirement(BaseModel):
    title: str = Field(min_length=5, max_length=255)
    description: str = Field(min_length=10, max_length=5000)
    requirement_type: Literal["functional", "non_functional"]
    priority: Literal["critical", "high", "medium", "low"]
    confidence_score: float = Field(ge=0.0, le=1.0)
    source_text: str = Field(min_length=1, max_length=5000)


class RequirementExtractionResult(BaseModel):
    requirements: list[ExtractedRequirement]


class GeminiExtractionResult(BaseModel):
    requirements: list[ExtractedRequirement] = Field(max_length=50)
