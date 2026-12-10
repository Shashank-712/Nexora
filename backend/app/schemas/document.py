from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.document import DocumentStatus


class DocumentResponse(BaseModel):
    id: int
    project_id: int
    uploaded_by_id: int
    original_filename: str
    mime_type: str
    file_size: int
    checksum_sha256: str
    version: int
    status: DocumentStatus
    failure_reason: str | None
    uploaded_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DocumentProcessingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: DocumentStatus
    extracted_text: str | None
    failure_reason: str | None