import logging
import json

from google import genai
from google.genai import types

from app.core.config import settings
from app.schemas.requirement.intelligence import RequirementIntelligenceResult


logger = logging.getLogger(__name__)


class IntelligenceProviderError(Exception):
    """Raised when requirement intelligence analysis fails."""


def analyze_requirements(
    requirements: list[dict],
) -> RequirementIntelligenceResult:
    if not settings.GEMINI_API_KEY:
        raise IntelligenceProviderError("Gemini API is not configured.")

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    prompt = f"""
You are a senior software requirements analyst.

Analyze only the supplied software requirements. Do not invent business
context, features, rules, constraints, or missing details.

Identify:
- Ambiguous or vague wording
- Possible duplicate or overlapping requirements
- Weak or missing acceptance/test criteria
- Incomplete or underspecified requirements
- Clarity and specificity issues
- Practical improvement suggestions

Every finding must reference a requirement ID and include short evidence
from the supplied requirement. Recommendations are advisory only.
Do not rewrite or modify any requirement record.

Score each requirement using this rubric:
- clarity: 0-30
- testability: 0-30
- completeness: 0-20
- specificity: 0-20
- total: sum of the four scores, 0-100

overall_score should be the rounded average of all requirement totals.
Use finding categories: ambiguity, duplicate, testability, completeness,
clarity. Use severity: low, medium, high.
Only use IDs and requirement keys present in the input.
Include every analyzed requirement ID in analyzed_requirement_ids.

Return valid JSON matching the schema.

Requirements:
{json.dumps(requirements, ensure_ascii=False, indent=2)}
"""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RequirementIntelligenceResult,
                temperature=0.1,
            ),
        )

        if not response.text:
            raise IntelligenceProviderError(
                "Gemini returned an empty intelligence report."
            )

        result = RequirementIntelligenceResult.model_validate_json(
            response.text
        )

        supplied_ids = {item["id"] for item in requirements}

        if not set(result.analyzed_requirement_ids).issubset(supplied_ids):
            raise IntelligenceProviderError(
                "Gemini returned unknown requirement IDs."
            )

        if any(item.requirement_id not in supplied_ids for item in result.findings):
            raise IntelligenceProviderError(
                "Gemini finding references an unknown requirement."
            )

        if any(
            item.requirement_id not in supplied_ids
            for item in result.quality_scores
        ):
            raise IntelligenceProviderError(
                "Gemini score references an unknown requirement."
            )

        return result

    except IntelligenceProviderError:
        raise

    except Exception as exc:
        logger.exception("Gemini requirement intelligence analysis failed")
        raise IntelligenceProviderError(
            "Gemini requirement intelligence analysis failed."
        ) from exc
