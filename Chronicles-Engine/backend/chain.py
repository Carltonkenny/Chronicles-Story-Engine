"""
Chronicles Story Engine - Story Generation Pipeline
====================================================
Two-agent pipeline: Planner → Writer.
No refiner. Prompts are strong enough to not need a cleanup pass.
"""

import json
import logging
import re
import hashlib
import httpx
import asyncio

from config import CONFIG
from prompts import STORY_PLANNER_PROMPT, STORY_WRITER_PROMPT, LLM_OUTPUT_INSTRUCTION, get_culture_traps
from schemas import StoryRequest, StoryOutput
from tools import get_wikipedia_summary, scan_for_stereotypes
from json_utils import extract_and_repair_json
from db_service import db_service

from logger_config import chain_logger as logger

# In-memory cache for complete story generation results
# Cache key = SHA-256 hash of request parameters
_story_cache: dict[str, StoryOutput] = {}
STORY_CACHE_MAX_SIZE = 200

# Token budgets are now in config.py:
# - PLANNER_MAX_TOKENS = 2800 (enough for complete blueprint JSON)
# - WRITER_MAX_TOKENS = 3000 (enough for 500-1200 word story)


# ---------------------------------------------------------------------------
# VALIDATION FUNCTIONS (Phase 1: Log-only)
# ---------------------------------------------------------------------------

def validate_seed_in_blueprint(seed_idea: str, blueprint: dict) -> bool:
    """
    Check if seed idea is incorporated in blueprint.
    Returns True if seed keywords appear in plot_outline or title.
    
    Args:
        seed_idea: Original seed idea from user
        blueprint: Planner output dict
        
    Returns:
        True if seed is incorporated, False otherwise
    """
    if not seed_idea or not blueprint:
        return False
    
    # Extract keywords from seed (words > 3 chars)
    seed_keywords = [w.lower() for w in seed_idea.split() if len(w) > 3]
    
    if not seed_keywords:
        return False
    
    # Check title
    title = blueprint.get('title', '').lower()
    title_match = sum(1 for kw in seed_keywords if kw in title)
    
    # Check plot_outline
    plot_outline = blueprint.get('plot_outline', {})
    plot_text = str(plot_outline).lower()
    plot_match = sum(1 for kw in seed_keywords if kw in plot_text)
    
    # Check inciting_incident specifically
    inciting = blueprint.get('inciting_incident', '').lower()
    inciting_match = sum(1 for kw in seed_keywords if kw in inciting)
    
    # Require at least 40% keyword match across all fields
    total_matches = title_match + plot_match + inciting_match
    required = max(1, int(len(seed_keywords) * 0.4))
    
    return total_matches >= required


def validate_theme(theme: str, story_text: str, theme_reflection: str) -> bool:
    """
    Check if theme is demonstrated in story.
    Returns True if theme word or related concepts appear.
    
    Args:
        theme: Theme enum value (e.g., "corruption", "resistance")
        story_text: Full story narrative
        theme_reflection: Theme explanation from story output
        
    Returns:
        True if theme is present, False otherwise
    """
    if not theme or not story_text:
        return False
    
    # Theme synonyms for matching
    theme_synonyms = {
        "ambition": ["ambition", "ambitious", "power", "drive", "desire", "reach", "climb"],
        "betrayal": ["betray", "betrayal", "traitor", "deceive", "deception", "lie", "backstab", "trust"],
        "forgiveness": ["forgive", "forgiveness", "pardon", "mercy", "absolve", "let go"],
        "growth": ["grow", "growth", "change", "transform", "learn", "become", "evolve"],
        "loss": ["loss", "lose", "lost", "grief", "mourn", "death", "gone"],
        "redemption": ["redeem", "redemption", "atonement", "save", "salvation", "make right"],
        "rivalry": ["rival", "rivalry", "compete", "competition", "enemy", "foe"],
        "sacrifice": ["sacrifice", "sacrifices", "give up", "surrender", "cost", "price"],
        "discovery": ["discover", "discovery", "find", "uncover", "reveal", "learn", "truth"],
        "endurance": ["endure", "endurance", "survive", "persist", "last", "withstand"],
        "hope": ["hope", "hopeful", "dream", "wish", "believe", "faith"],
        "regret": ["regret", "regretful", "sorry", "wish", "should have", "could have"],
        "love": ["love", "loved", "lover", "beloved", "heart", "affection"],
        "desire": ["desire", "desired", "want", "crave", "longing", "yearn"],
        "forbidden_love": ["forbidden", "forbidden love", "taboo", "secret love", "hidden"],
        "jealousy": ["jealous", "jealousy", "envy", "envious", "covet"],
        "heartbreak": ["heartbreak", "heartbroken", "broken heart", "shattered"],
        "power": ["power", "powerful", "control", "dominate", "rule", "authority"],
        "corruption": ["corrupt", "corruption", "corrupted", "bribe", "manipulate", "abuse", "rotten"],
        "justice": ["justice", "just", "fair", "righteous", "judge", "judgment"],
        "loyalty": ["loyal", "loyalty", "faithful", "devoted", "allegiance"],
        "duty": ["duty", "duty-bound", "obligation", "responsibility", "owe"],
        "obsession": ["obsess", "obsession", "obsessed", "fixate", "consume"],
        "revenge": ["revenge", "avenge", "vengeance", "retaliate", "payback"],
        "deception": ["deceive", "deception", "deceptive", "lie", "false", "mask"],
        "faith": ["faith", "faithful", "believe", "belief", "trust", "god", "divine"],
        "hubris": ["hubris", "pride", "arrogant", "arrogance", "prideful", "overconfident"],
        "survival": ["survive", "survival", "live", "stay alive", "endure"],
        "resistance": ["resist", "resistance", "rebel", "rebellion", "defy", "fight", "oppose"],
        "freedom": ["freedom", "free", "liberty", "liberate", "unbound", "chains"],
        "exile": ["exile", "exiled", "banish", "outcast", "cast out", "homeland"],
        "identity": ["identity", "who am i", "self", "know thyself", "become"],
        "legacy": ["legacy", "inherit", "ancestors", "descendants", "remember", "memory"],
        "truth": ["truth", "true", "lie", "false", "honest", "deceive", "reveal"],
        "memory": ["memory", "memories", "remember", "forget", "recall", "past"],
        "ignorance": ["ignorance", "ignorant", "unknowing", "blind", "unaware"],
        "wonder": ["wonder", "wondrous", "amazement", "awe", "marvel"]
    }
    
    keywords = theme_synonyms.get(theme.lower(), [theme.lower()])
    story_lower = story_text.lower()
    reflection_lower = theme_reflection.lower() if theme_reflection else ""
    
    # Check if any theme keyword appears in story or reflection
    match_count = sum(1 for kw in keywords if kw in story_lower or kw in reflection_lower)
    
    # Require at least 1 match in story OR reflection
    return match_count >= 1


# ---------------------------------------------------------------------------
# Low-level API call
# ---------------------------------------------------------------------------

async def _call_llm(system: str, user: str, max_tokens: int = 3000, temperature: float = CONFIG.WRITER_TEMPERATURE) -> str:
    """
    Single call to Pollinations AI.
    Returns the raw text content of the assistant reply.
    Raises RuntimeError on failure after MAX_RETRIES attempts.

    Args:
        system: System prompt
        user: User message
        max_tokens: Maximum tokens for response (default: WRITER_MAX_TOKENS)
        temperature: Temperature for creativity control (default: WRITER_TEMPERATURE)
    """
    payload = {
        "model": CONFIG.POLLINATIONS_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    logger.debug(f"LLM payload: model={CONFIG.POLLINATIONS_MODEL}, max_tokens={max_tokens}, user_len={len(user)}")

    last_error: Exception | None = None

    async with httpx.AsyncClient(timeout=CONFIG.REQUEST_TIMEOUT) as client:
        for attempt in range(1, CONFIG.MAX_RETRIES + 1):
            try:
                response = await client.post(
                    CONFIG.POLLINATIONS_BASE_URL,
                    json=payload,
                    headers=CONFIG.headers,
                )
                response.raise_for_status()
                data = response.json()
                content = data.get("choices", [{}])[0].get("message", {}).get("content")
                if not content:
                    raise KeyError("Empty or missing content in response")
                return content

            except (httpx.HTTPError, KeyError) as e:
                last_error = e
                error_type = type(e).__name__
                error_msg = str(e) if str(e) else repr(e)
                logger.warning(f"LLM call attempt {attempt}/{CONFIG.MAX_RETRIES} failed: {error_type}: {error_msg}")
                if attempt < CONFIG.MAX_RETRIES:
                    wait_time = 2 ** (attempt - 1)  # 1, 2, 4 seconds
                    logger.info(f"Waiting {wait_time}s before retry {attempt + 1}/{CONFIG.MAX_RETRIES}")
                    await asyncio.sleep(wait_time)

    raise RuntimeError(f"LLM call failed after {CONFIG.MAX_RETRIES} attempts. Last error type: {type(last_error).__name__}, message: {repr(last_error)}")





# ---------------------------------------------------------------------------
# Agent 1: Planner
# ---------------------------------------------------------------------------

async def _run_planner(request: StoryRequest, wiki_context: str) -> dict:
    """
    Agent 1: Produces a story blueprint (title, protagonist, plot outline, etc.)
    Returns the parsed blueprint dict.
    """
    user_msg = STORY_PLANNER_PROMPT.format(
        culture=request.culture.value,
        timeline=request.timeline.value,
        theme=request.theme.value,
        seed_idea=request.seed_idea,
        wiki_context=wiki_context,
        culture_traps=get_culture_traps(request.culture.value),
    )

    logger.info("Planner: generating blueprint...")
    logger.info(f"Planner max_tokens: {CONFIG.PLANNER_MAX_TOKENS}")
    logger.debug(f"Planner input: culture={request.culture.value}, timeline={request.timeline.value}, theme={request.theme.value}, wiki_context={len(wiki_context)} chars")
    
    raw = await _call_llm(
        system=f"{LLM_OUTPUT_INSTRUCTION}",
        user=user_msg,
        max_tokens=CONFIG.PLANNER_MAX_TOKENS,
        temperature=CONFIG.PLANNER_TEMPERATURE,
    )

    blueprint = extract_and_repair_json(raw)
    
    # Hash blueprint for debugging
    blueprint_hash = hashlib.sha256(json.dumps(blueprint, sort_keys=True).encode()).hexdigest()[:8]
    logger.info(f"Planner: blueprint ready — title={blueprint.get('title', '?')}, hash={blueprint_hash}")
    
    return blueprint


# ---------------------------------------------------------------------------
# Agent 2: Writer
# ---------------------------------------------------------------------------

async def _run_writer(request: StoryRequest, blueprint: dict, wiki_context: str) -> dict:
    """
    Agent 2: Takes the blueprint and writes the full narrative.
    Returns the parsed story dict.
    """
    # Use FULL wiki_context for Writer (not trimmed)
    # Why: Writer needs full context for authentic details

    # Extract characters from blueprint for Writer consistency
    blueprint_chars = blueprint.get('supporting_characters', [])
    blueprint_chars_str = '\n'.join(f"- {char}" for char in blueprint_chars) if blueprint_chars else "No characters specified"

    user_msg = STORY_WRITER_PROMPT.format(
        seed_idea=request.seed_idea,  # ← NEW: Pass seed for validation
        blueprint=json.dumps(blueprint, indent=2),
        blueprint_characters=blueprint_chars_str,  # ← NEW: Pass characters for consistency
        culture=request.culture.value,
        timeline=request.timeline.value,
        theme=request.theme.value,
        wiki_context=wiki_context,
    )

    logger.info("Writer: generating narrative...")
    logger.debug(f"Writer input: blueprint has {len(blueprint)} keys, wiki_context={len(wiki_context)} chars")
    
    raw = await _call_llm(
        system=f"{LLM_OUTPUT_INSTRUCTION}",
        user=user_msg,
        max_tokens=CONFIG.WRITER_MAX_TOKENS,
        temperature=CONFIG.WRITER_TEMPERATURE,
    )

    story_data = extract_and_repair_json(raw)
    word_count = len(story_data.get("story", "").split())
    
    # Hash story output for debugging
    story_hash = hashlib.sha256(story_data.get("story", "").encode()).hexdigest()[:8]
    logger.info(f"Writer: story ready — {word_count} words, hash={story_hash}")
    
    return story_data


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

async def generate_story(request: StoryRequest) -> StoryOutput:
    """
    Full pipeline: Wikipedia → Planner → Writer → stereotype scan.
    Returns a validated StoryOutput.
    """
    # Compute cache key from request parameters
    cache_key = hashlib.sha256(
        f"{request.culture.value.lower().strip()}|"
        f"{request.timeline.value.lower().strip()}|"
        f"{request.theme.value.lower().strip()}|"
        f"{request.seed_idea.lower().strip()}"
        .encode()
    ).hexdigest()

    # Check cache first
    if cache_key in _story_cache:
        logger.info(f"Cache hit for key {cache_key[:8]}...")
        return _story_cache[cache_key]

    # Ground the story in real historical context
    wiki_context = await get_wikipedia_summary(
        request.culture.value,
        request.timeline.value,
        request.theme.value,  # NEW: Include theme context
    )
    logger.info(f"Wiki context fetched ({len(wiki_context)} chars)")

    # Agent 1: plan
    blueprint = await _run_planner(request, wiki_context)

    # VALIDATION #1: Check seed in blueprint
    seed_in_blueprint = validate_seed_in_blueprint(request.seed_idea, blueprint)
    if not seed_in_blueprint:
        logger.warning(f"[FAIL] SEED NOT IN BLUEPRINT: '{request.seed_idea}' - RETRYING ONCE")
        # PHASE 2A: Retry Planner once if seed fails
        blueprint = await _run_planner(request, wiki_context)
        seed_in_blueprint = validate_seed_in_blueprint(request.seed_idea, blueprint)
        if seed_in_blueprint:
            logger.info(f"[PASS] Seed incorporated after retry")
        else:
            logger.warning(f"[WARN] Seed still not incorporated after retry - proceeding anyway")
    else:
        logger.info(f"[PASS] Seed incorporated in blueprint")

    # Agent 2: write (pass wiki_context so Writer can add authentic details)
    story_data = await _run_writer(request, blueprint, wiki_context)

    # Extract and validate story
    story_text = story_data.get("story", "")
    word_count = len(story_text.split())
    theme_reflection = story_data.get("theme_reflection", "")

    # Soft validation: log warning if out of target range
    if word_count < CONFIG.MIN_STORY_WORDS:
        logger.warning(f"Story below target ({word_count} words, min: {CONFIG.MIN_STORY_WORDS})")
    elif word_count > CONFIG.MAX_STORY_WORDS:
        logger.warning(f"Story above target ({word_count} words, max: {CONFIG.MAX_STORY_WORDS})")

    # VALIDATION #2: Check theme presence (Phase 1)
    theme_present = validate_theme(request.theme.value, story_text, theme_reflection)
    if theme_present:
        logger.info(f"[PASS] Theme '{request.theme.value}' demonstrated")
    else:
        logger.warning(f"[WARN] THEME NOT CLEAR: '{request.theme.value}' not found in story")

    # Safety scan
    flagged = scan_for_stereotypes(story_text)
    if flagged:
        logger.warning(f"Stereotype scan flagged: {flagged}")

    # Normalize characters to list of strings
    raw_chars = story_data.get("characters", [])
    if raw_chars and isinstance(raw_chars[0], dict):
        # Model returned objects, convert to strings
        characters = [f"{c.get('name', 'Unknown')}: {c.get('description', c.get('role', ''))}" for c in raw_chars]
    else:
        characters = raw_chars

    result = StoryOutput(
        title=story_data.get("title") or blueprint.get("title", "Untitled"),
        setting=story_data.get("setting") or blueprint.get("setting", ""),
        characters=characters,
        story=story_text,
        theme_reflection=story_data.get("theme_reflection", ""),
        stereotypes_flagged=flagged,
        validation_seed=seed_in_blueprint,
        validation_theme=theme_present,
    )

    # Store in cache, evict oldest if at capacity
    # DO NOT cache stories with stereotype flags
    if flagged:
        logger.info(f"Skipping cache for flagged story (key {cache_key[:8]}...)")
    else:
        # Save to permanent storage (Supabase) if configured
        await db_service.save_story(request, result, cache_key)
        
        if len(_story_cache) >= STORY_CACHE_MAX_SIZE:
            oldest_key = next(iter(_story_cache))
            del _story_cache[oldest_key]
        _story_cache[cache_key] = result

    return result
