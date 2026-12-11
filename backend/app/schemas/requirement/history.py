from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class RequirementHistoryResponse(BaseModel):
    id: int
    requirement_id: int
    changed_by_id: int
    change_type: str
    previous_values: dict[str, Any]
    new_values: dict[str, Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
