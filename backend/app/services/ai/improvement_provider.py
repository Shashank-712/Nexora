import logging

from google import genai
from google.genai import types

from app.core.config import settings
from app.schemas.requirement.improvement import RequirementImprovementResult

logger = logging.getLogger(__name__)


class RequirementImprovementProviderError(Exception):
    """Raised when AI requirement improvement fails."""


def improve_requirement(requirement: dict) -> RequirementImprovementResult:
    if not settings.GEMINI_API_KEY:
        raise RequirementImprovementProviderError(
            "Gemini API is not configured."
        )

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    prompt = f"""
You are a senior software requirements engineer.

Improve the following requirement while preserving its original meaning.

Rules:
- Do not invent business rules, features, policies, or system behavior.
- Make the requirement clear, specific, and testable.
- Generate 3 to 6 acceptance criteria.
- Generate 3 to 6 practical test scenarios.
- Identify missing information as uncertainty instead of inventing it.
- Keep the output concise and implementation-ready.
- Explain briefly what was improved.

Requirement:
Title: {requirement["title"]}
Description: {requirement["description"]}
Type: {requirement["requirement_type"]}
Priority: {requirement["priority"]}
Source Evidence: {requirement.get("source_text") or "Not provided"}
"""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RequirementImprovementResult,
                temperature=0.2,
            ),
        )

        if not response.text:
            raise RequirementImprovementProviderError(
                "Gemini returned an empty response."
            )

        return RequirementImprovementResult.model_validate_json(
            response.text
        )

    except RequirementImprovementProviderError:
        raise

    except Exception as exc:
        logger.exception("Requirement improvement generation failed")

        raise RequirementImprovementProviderError(
            "AI requirement improvement failed."
        ) from exc