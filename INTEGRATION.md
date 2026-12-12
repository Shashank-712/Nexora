# Nexora v0.4.0 — Requirement Intelligence integration

This feature is additive and leaves requirement CRUD, edits, reviews, and history untouched.

## Add model registration
In `backend/app/models/__init__.py`, import:
`from app.models.requirement_intelligence import RequirementIntelligenceReport`
and add `RequirementIntelligenceReport` to the existing `__all__` list (if present).

## Add router registration
In the existing `backend/app/api/v1/__init__.py` router setup, import:
`from app.api.v1.endpoints import intelligence`
and include it alongside existing routers:
`api_router.include_router(intelligence.router)`
Preserve the current API prefix/version setup; don't replace the file wholesale.

## Dependency
Uses the existing Google GenAI SDK and `GEMINI_API_KEY`. Set optional:
`GEMINI_INTELLIGENCE_MODEL=gemini-2.5-flash`
in backend environment. If your existing provider uses a different SDK/client pattern, tell me and I will align this module exactly.

## Migration
Migration follows v0.3.3 head `1c9e7b2a4d61`:
`alembic -c ..\\alembic.ini upgrade head`
Run from `C:\\Nexora\\backend`.

## API
- `POST /api/v1/projects/{project_id}/requirements/analyze`
  Runs fresh analysis and stores a report.
- `GET /api/v1/projects/{project_id}/requirements/intelligence`
  Lists saved reports newest first.

The response includes overall score, summary, per-requirement rubric scores, findings, evidence, and suggested improvements.

## Important
- Analysis is advisory and read-only against requirement rows.
- Reports are stored snapshots; re-run analysis to refresh.
- Confirm your Google GenAI SDK version supports `response_schema` with a Pydantic model. If it does not, I'll adjust the provider to match your installed version.
