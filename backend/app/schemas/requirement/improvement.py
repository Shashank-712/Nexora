from pydantic import BaseModel, Field


class RequirementImprovementResult(BaseModel):
    improved_title: str = Field(min_length=5, max_length=255)
    improved_description: str = Field(min_length=10, max_length=5000)

    acceptance_criteria: list[str] = Field(
        min_length=1,
        max_length=8,
    )

    test_scenarios: list[str] = Field(
        min_length=1,
        max_length=8,
    )

    rationale: str = Field(min_length=5, max_length=1000)