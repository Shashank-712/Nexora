
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class WorkspaceMemberResponse(BaseModel):
    workspace_id: int
    user_id: int
    role: str
    joined_at: datetime

    model_config = ConfigDict(from_attributes=True)
