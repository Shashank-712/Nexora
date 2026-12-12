from datetime import datetime
from pydantic import BaseModel, Field

class IntelligenceFinding(BaseModel):
    requirement_id: int
    requirement_key: str
    category: str
    severity: str
    title: str
    explanation: str
    evidence: str
    recommendation: str

class RequirementQuality(BaseModel):
    requirement_id: int
    requirement_key: str
    clarity: int = Field(ge=0, le=30)
    testability: int = Field(ge=0, le=30)
    completeness: int = Field(ge=0, le=20)
    specificity: int = Field(ge=0, le=20)
    total: int = Field(ge=0, le=100)
    rationale: str
    improvement_suggestion: str

class RequirementIntelligenceResult(BaseModel):
    overall_score: int = Field(ge=0, le=100)
    summary: str
    findings: list[IntelligenceFinding]
    quality_scores: list[RequirementQuality]
    analyzed_requirement_ids: list[int]

class RequirementIntelligenceReportResponse(BaseModel):
    id: int
    project_id: int
    created_by_id: int | None
    model_name: str
    overall_score: int
    summary: str
    results: RequirementIntelligenceResult
    created_at: datetime
    model_config = {"from_attributes": True}
