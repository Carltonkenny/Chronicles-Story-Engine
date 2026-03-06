"""
Chronicles Story Engine - JSON Utilities
=========================================
Self-healing layer for LLM-generated JSON.
Catches and repairs common hallucination patterns before parsing.
"""

import re
import json
import logging

logger = logging.getLogger("chronicles-json-utils")


# ---------------------------------------------------------------------------
# Core repair function
# ---------------------------------------------------------------------------

def repair_json(json_str: str) -> str:
    """
    Apply a series of regex fixes to a potentially malformed JSON string
    from an LLM and return a valid (or improved) JSON string.
    
    Repair stages (in order):
      1. Strip whitespace
      2. Fix literal newlines inside string values
      3. Fix trailing commas
      4. Fix "Key": "Value" hallucinations inside lists
      5. Fix "key: value" unified-string hallucinations in objects
      6. Fix unquoted values after known keys
      7. Truncate trailing garbage after final }
    """
    if not json_str:
        return ""

    # 1. Clean up spacing
    json_str = json_str.strip()

    # 2. Fix literal newlines within string values
    #    LLM sometimes outputs actual newlines instead of \n
    def fix_newlines_in_strings(match):
        return match.group(0).replace('\n', '\\n').replace('\r', '')

    json_str = re.sub(
        r'"[^"\\]*(?:\\.[^"\\]*)*"',
        fix_newlines_in_strings,
        json_str,
        flags=re.DOTALL
    )

    # 3. Fix trailing commas in arrays and objects
    #    e.g. [1, 2, 3,] -> [1, 2, 3]
    json_str = re.sub(r',\s*([\]}])', r'\1', json_str)

    # 4. Fix "Key": "Value" hallucinations inside JSON ARRAYS
    #    The LLM sometimes outputs ["Name": "Role"] instead of ["Name: Role"]
    #    We convert dict-style entries inside square brackets to strings.
    json_str = re.sub(
        r'\[\s*"([^"]+)"\s*:\s*"([^"]*)"',
        r'["\1: \2"',
        json_str
    )
    json_str = re.sub(
        r',\s*"([^"]+)"\s*:\s*"([^"]*)"\s*(?=[,\]])',
        r', "\1: \2"',
        json_str
    )

    # 5. Fix "key: value" unified-string hallucinations in objects
    #    The LLM merges key and value into one string: "title: The Story"
    #    instead of "title": "The Story"
    #    Strategy: Find "word_word: content" patterns that look like JSON keys
    #    We look for strings that START with a snake_case identifier followed by ":"
    #    and are followed by , or } (indicating they're at the object level).
    json_str = re.sub(
        r'"([a-z][a-z0-9_]*):\s*([^"]+)"(?=\s*[,}])',
        r'"\1": "\2"',
        json_str
    )

    # 6. Truncate trailing garbage after final closing brace
    #    LLMs sometimes add commentary after the JSON
    last_brace = json_str.rfind('}')
    if last_brace != -1:
        json_str = json_str[:last_brace + 1]

    return json_str


# ---------------------------------------------------------------------------
# Extract + Repair + Parse
# ---------------------------------------------------------------------------

def extract_and_repair_json(raw: str) -> dict:
    """
    Extract JSON from markdown fences or raw text, repair it, and parse.
    
    Strategy:
      1. Try to find JSON in ```json ... ``` fences
      2. Fall back to first { ... } block
      3. Run repair_json on the extracted string
      4. Attempt json.loads
      5. If still broken, log the repaired string for debugging
    
    Raises ValueError on failure.
    """
    # Try a fenced block first
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw, re.DOTALL)
    json_str = fenced.group(1) if fenced else None

    # Fall back to first { ... } if no fence
    if not json_str:
        brace = re.search(r"\{.*\}", raw, re.DOTALL)
        json_str = brace.group(0) if brace else None

    if not json_str:
        raise ValueError(f"No JSON found in model output. Raw: {raw[:300]}")

    # First try parsing as-is (skip repair if already valid)
    try:
        return json.loads(json_str)
    except json.JSONDecodeError:
        pass  # Expected — proceed to repair

    # Run repair pipeline
    repaired = repair_json(json_str)

    try:
        return json.loads(repaired)
    except json.JSONDecodeError as e:
        # Log both raw and repaired for debugging
        logger.error(f"JSON repair FAILED. Raw (500 chars): {json_str[:500]}")
        logger.error(f"Repaired (500 chars): {repaired[:500]}")
        raise ValueError(f"Invalid JSON after repair: {e}")
