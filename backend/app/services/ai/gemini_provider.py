
import logging

from google import genai
from google.genai import types

from app.core.config import settings
from app.schemas.requirement.extraction import GeminiExtractionResult


logger = logging.getLogger(__name__)


class GeminiProviderError(Exception):
    """Raised when Gemini extraction fails or returns unusable output."""


def extract_requirements_from_text(
    document_text: str,
) -> GeminiExtractionResult:
    if not settings.GEMINI_API_KEY:
        raise GeminiProviderError("Gemini API is not configured.")

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    prompt = f"""
You are a senior software requirements analyst.

Analyze the document below and extract explicit software requirements.

Rules:
- Extract only requirements supported by the document.
- Never invent features, constraints, business rules, or behavior.
- Convert relevant statements into clear, concise, testable requirements.
- Classify each requirement as functional or non_functional.
- Assign a priority based on explicit importance or reasonable impact.
  If no priority is stated, use medium.
- Confidence is your confidence that the requirement is grounded in
  the source, not a measure of importance.
- source_text must be a short exact quotation from the document
  that supports the requirement.
- Exclude generic descriptions, headings, marketing claims,
  and statements that cannot be expressed as a requirement.
- Avoid duplicate or overlapping requirements.
- Return an empty requirements list if no clear requirements exist.
- Limit output to {settings.AI_EXTRACTION_MAX_REQUIREMENTS} requirements.

Return valid JSON matching this structure:
{{
  "requirements": [
    {{
      "title": "Requirement title",
      "description": "Testable requirement description",
      "requirement_type": "functional",
      "priority": "medium",
      "confidence_score": 0.95,
      "source_text": "Exact supporting quotation",
      "source_page": null
    }}
  ]
}}

Document:
---
{document_text}
---
"""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )

        if not response.text:
            raise GeminiProviderError("Gemini returned an empty response.")

        result = GeminiExtractionResult.model_validate_json(
            response.text
        )

        if len(result.requirements) > settings.AI_EXTRACTION_MAX_REQUIREMENTS:
            result.requirements = result.requirements[
                : settings.AI_EXTRACTION_MAX_REQUIREMENTS
            ]

        return result

    except GeminiProviderError:
        raise

    except Exception as exc:
        logger.exception("Gemini requirement extraction failed")
        raise GeminiProviderError(
            "Gemini requirement extraction failed."
        ) from exc
