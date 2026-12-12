from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Integer, JSON, Numeric, String, Text, func, Index
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base

class RequirementIntelligenceReport(Base):
    __tablename__ = "requirement_intelligence_reports"
    __table_args__ = (Index("ix_req_intel_project_created", "project_id", "created_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    model_name: Mapped[str] = mapped_column(String(100), nullable=False)
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    results: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
