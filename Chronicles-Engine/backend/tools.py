"""
Chronicles Story Engine - External Tools
========================================
Wikipedia lookup, DB context, and stereotype detection utilities.
"""

import logging
import re
import time
import sqlite3
import json
import httpx
from pathlib import Path
from typing import Optional

from prompts import STEREOTYPE_PATTERNS

logger = logging.getLogger("chronicles-tools")

# Database path
DB_PATH = Path(__file__).parent / "chronicles.db"

# LRU cache with TTL for Wikipedia summaries
# Cache stores (timestamp, result) tuples
WIKI_CACHE: dict[str, tuple[float, str]] = {}
WIKI_CACHE_TTL = 86400  # Cache expires after 24 hours
WIKI_CACHE_MAX_SIZE = 100  # Maximum number of entries

# In-memory cache for DB content (loaded once, ~0.1ms access)
_DB_CACHE: dict[str, dict] = {}


def _load_db_cache():
    """Load all cultures, timelines, and themes from DB into memory."""
    global _DB_CACHE
    if _DB_CACHE:
        return  # Already loaded

    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        # Load cultures
        cursor.execute("SELECT id, name, fallback_text, traps, redirects FROM cultures")
        for row in cursor.fetchall():
            _DB_CACHE[f"culture:{row['id']}"] = {
                "name": row["name"],
                "fallback_text": row["fallback_text"] or "",
                "traps": json.loads(row["traps"]) if row["traps"] else [],
                "redirects": json.loads(row["redirects"]) if row["redirects"] else [],
            }

        # Load timelines
        cursor.execute("SELECT id, name, fallback_text, era_dates FROM timelines")
        for row in cursor.fetchall():
            _DB_CACHE[f"timeline:{row['id']}"] = {
                "name": row["name"],
                "fallback_text": row["fallback_text"] or "",
                "era_dates": row["era_dates"] or "",
            }

        # Load themes
        cursor.execute("SELECT id, name, craft_notes FROM themes")
        for row in cursor.fetchall():
            _DB_CACHE[f"theme:{row['id']}"] = {
                "name": row["name"],
                "craft_notes": row["craft_notes"] or "",
            }

        conn.close()
        logger.info(f"DB cache loaded: {len(_DB_CACHE)} entries")
    except Exception as e:
        logger.error(f"Failed to load DB cache: {e}")


def get_db_fallback(category: str, slug: str) -> str:
    """
    Get fallback text from the DB cache.
    
    Args:
        category: 'culture', 'timeline', or 'theme'
        slug: The identifier (e.g., 'roman', 'medieval', 'betrayal')
    
    Returns:
        Fallback text string, or generic placeholder
    """
    _load_db_cache()
    key = f"{category}:{slug}"
    entry = _DB_CACHE.get(key, {})
    
    if category == "culture":
        return entry.get("fallback_text", f"Historical setting: {slug.replace('_', ' ').title()}.")
    elif category == "timeline":
        return entry.get("fallback_text", f"Historical period: {slug.replace('_', ' ').title()}.")
    elif category == "theme":
        return entry.get("craft_notes", f"Theme: {slug.replace('_', ' ').title()}.")
    return ""


# In-memory cache for visual elements (loaded on first query)
_VISUAL_CACHE: dict[str, list] = {}


def get_visual_elements(culture: str, timeline: str) -> dict:
    """
    Query visual_elements DB table for structured visual data.
    
    Returns rich, category-organized visual context for image generation:
    clothing items with materials & hex colors, architecture details,
    lighting conditions, artifacts, hairstyles, and color palettes.
    
    This is STRICTLY DB-driven — no LLM guessing.
    
    Args:
        culture:  Culture slug (e.g., 'british_empire', 'roman', 'viking')
        timeline: Timeline slug (e.g., 'surveillance_era', 'medieval')
    
    Returns:
        Dict with keys per category, each containing a list of element dicts:
        {
            "clothing": [{"name": ..., "description": ..., "materials": [...], "colors": [...]}],
            "architecture": [...],
            "artifact": [...],
            "lighting": [...],
            "hairstyle": [...],
            "color_palette": [...],
        }
        Returns empty category lists if no data exists.
    """
    cache_key = f"{culture}:{timeline}"
    
    # Check in-memory cache first
    if cache_key in _VISUAL_CACHE:
        return _VISUAL_CACHE[cache_key]
    
    result = {
        "clothing": [],
        "architecture": [],
        "artifact": [],
        "lighting": [],
        "hairstyle": [],
        "color_palette": [],
    }
    
    try:
        conn = sqlite3.connect(str(DB_PATH))
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute(
            """SELECT category, name, description, materials, colors 
               FROM visual_elements 
               WHERE culture = ? AND timeline = ?
               ORDER BY category, id""",
            (culture, timeline)
        )
        
        for row in cursor.fetchall():
            category = row["category"]
            if category not in result:
                result[category] = []
            
            element = {
                "name": row["name"],
                "description": row["description"] or "",
                "materials": json.loads(row["materials"]) if row["materials"] else [],
                "colors": json.loads(row["colors"]) if row["colors"] else [],
            }
            result[category].append(element)
        
        conn.close()
        
        total = sum(len(v) for v in result.values())
        if total > 0:
            logger.info(f"Visual elements loaded: {total} items for {culture}/{timeline}")
        else:
            logger.debug(f"No visual elements found for {culture}/{timeline}")
        
        # Cache for future calls
        _VISUAL_CACHE[cache_key] = result
        
    except Exception as e:
        logger.error(f"Failed to load visual elements: {e}")
    
    return result


def format_visual_elements_for_prompt(visual_data: dict) -> str:
    """
    Convert structured visual_elements data into a rich text block
    suitable for injection into LLM visual description prompts.
    
    Args:
        visual_data: Output from get_visual_elements()
    
    Returns:
        Formatted text block with all visual details, materials, and hex colors.
    """
    sections = []
    
    # Clothing
    if visual_data.get("clothing"):
        items = []
        for c in visual_data["clothing"]:
            colors_str = ", ".join(c["colors"][:3]) if c["colors"] else ""
            mats_str = ", ".join(c["materials"][:3]) if c["materials"] else ""
            items.append(f'{c["name"]}: {c["description"]} (materials: {mats_str}, colors: {colors_str})')
        sections.append("CLOTHING:\n" + "\n".join(f"  - {i}" for i in items))
    
    # Architecture
    if visual_data.get("architecture"):
        items = []
        for a in visual_data["architecture"]:
            colors_str = ", ".join(a["colors"][:3]) if a["colors"] else ""
            mats_str = ", ".join(a["materials"][:3]) if a["materials"] else ""
            items.append(f'{a["name"]}: {a["description"]} (materials: {mats_str}, colors: {colors_str})')
        sections.append("ARCHITECTURE:\n" + "\n".join(f"  - {i}" for i in items))
    
    # Artifacts (props)
    if visual_data.get("artifact"):
        items = [f'{a["name"]}: {a["description"]}' for a in visual_data["artifact"][:5]]
        sections.append("PROPS & ARTIFACTS:\n" + "\n".join(f"  - {i}" for i in items))
    
    # Lighting
    if visual_data.get("lighting"):
        items = [f'{l["name"]}: {l["description"]}' for l in visual_data["lighting"]]
        sections.append("LIGHTING:\n" + "\n".join(f"  - {i}" for i in items))
    
    # Hairstyles
    if visual_data.get("hairstyle"):
        items = [f'{h["name"]}: {h["description"]}' for h in visual_data["hairstyle"]]
        sections.append("HAIRSTYLES:\n" + "\n".join(f"  - {i}" for i in items))
    
    # Color palette
    if visual_data.get("color_palette"):
        items = []
        for p in visual_data["color_palette"]:
            colors_str = ", ".join(p["colors"]) if p["colors"] else ""
            items.append(f'{p["name"]}: {p["description"]} [{colors_str}]')
        sections.append("COLOR PALETTE:\n" + "\n".join(f"  - {i}" for i in items))
    
    if not sections:
        return "No specific visual reference data available for this culture+timeline combination."
    
    return "\n\n".join(sections)


async def get_wikipedia_summary(culture: str, timeline: str, theme: str = None) -> str:
    """
    Fetch Wikipedia summary for historical/cultural context.
    Falls back to DB-stored content when Wikipedia is unavailable.
    """
    CULTURE_PAGES = {
        "roman": "Roman Empire",
        "ancient_greek": "Ancient Greece",
        "egyptian": "Ancient Egypt",
        "viking": "Vikings",
        "japanese": "Feudal Japan",
        "persian": "Achaemenid Empire",
        "aztec": "Aztec Empire",
        "celtic": "Celts",
        "mughal": "Mughal Empire",
        "mauryan": "Maurya Empire",
        "chola": "Chola dynasty",
        "east_india_company": "East India Company",
        "ottoman": "Ottoman Empire",
        "byzantine": "Byzantine Empire",
        "tang_dynasty": "Tang dynasty",
        "mali_empire": "Mali Empire",
        "swahili_coast": "Swahili coast",
        "yoruba": "Yoruba people",
        "maya": "Maya civilization",
        "andean": "Andean civilizations",
        "polynesian": "Polynesians",
        "mesopotamian": "Mesopotamia",
        "stone_age": "Stone Age",
        "bronze_age": "Bronze Age",
        "iron_age": "Iron Age",
    }

    # Cultures where DB fallback is richer than Wikipedia
    FALLBACK_ONLY_CULTURES = {
        "east_india_company", "swahili_coast", "mali_empire",
        "yoruba", "polynesian", "andean",
        # Future/space cultures have no Wikipedia page
        "ai_hegemony", "digital_feudalism", "climate_migration",
        "bioengineering_age", "interplanetary_frontier", "star_engineering",
        "interstellar_exodus", "entropy_wars",
        # Modern ideological
        "nazi_germany", "soviet_union", "british_empire", "spanish_empire",
    }

    # Get culture context
    if culture in FALLBACK_ONLY_CULTURES:
        culture_context = get_db_fallback("culture", culture)
    else:
        page_title = CULTURE_PAGES.get(culture)
        if not page_title:
            culture_context = get_db_fallback("culture", culture)
        else:
            # Check cache first with TTL validation
            current_time = time.time()
            if page_title in WIKI_CACHE:
                cached_time, cached_result = WIKI_CACHE[page_title]
                if current_time - cached_time < WIKI_CACHE_TTL:
                    culture_context = cached_result
                else:
                    del WIKI_CACHE[page_title]
            else:
                url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{page_title.replace(' ', '_')}"
                try:
                    async with httpx.AsyncClient() as client:
                        response = await client.get(
                            url,
                            headers={"User-Agent": "Chronicles-Engine/2.0 (Educational Story Generation API)"},
                            timeout=5.0
                        )
                        response.raise_for_status()
                        data = response.json()
                        summary = data.get("extract", "")
                        sentences = summary.split(". ")[:3]
                        culture_context = ". ".join(sentences) + "." if sentences else ""
                        
                        # Save to cache with timestamp
                        if len(WIKI_CACHE) >= WIKI_CACHE_MAX_SIZE:
                            oldest_key = min(WIKI_CACHE.keys(), key=lambda k: WIKI_CACHE[k][0])
                            del WIKI_CACHE[oldest_key]
                        WIKI_CACHE[page_title] = (current_time, culture_context)
                except httpx.HTTPError:
                    culture_context = get_db_fallback("culture", culture)

    page_title = CULTURE_PAGES.get(culture)
    if not page_title:
        return get_db_fallback("culture", culture)

    # Check cache first with TTL validation
    current_time = time.time()
    if page_title in WIKI_CACHE:
        cached_time, cached_result = WIKI_CACHE[page_title]
        if current_time - cached_time < WIKI_CACHE_TTL:
            return cached_result
        del WIKI_CACHE[page_title]

    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{page_title.replace(' ', '_')}"

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                url,
                headers={"User-Agent": "Chronicles-Engine/2.0 (Educational Story Generation API)"},
                timeout=5.0
            )
            response.raise_for_status()

            data = response.json()
            summary = data.get("extract", "")

            # Return first 2-3 sentences for context
            sentences = summary.split(". ")[:3]
            result = ". ".join(sentences) + "." if sentences else ""

            # Save to cache with timestamp
            if len(WIKI_CACHE) >= WIKI_CACHE_MAX_SIZE:
                oldest_key = min(WIKI_CACHE.keys(), key=lambda k: WIKI_CACHE[k][0])
                del WIKI_CACHE[oldest_key]
            WIKI_CACHE[page_title] = (current_time, result)
            culture_context = result

    except httpx.HTTPError as e:
        logger.warning(f"Wikipedia fetch failed for '{page_title}': {e}. Using DB fallback.")
        culture_context = get_db_fallback("culture", culture)

    # Get timeline context (CRITICAL: This was missing!)
    timeline_context = get_db_fallback("timeline", timeline)

    # Get theme context (OPTIONAL: for additional guidance)
    theme_context = ""
    if theme:
        theme_context = get_db_fallback("theme", theme)

    # Combine all contexts
    combined = f"{culture_context}\n\n**Timeline Context ({timeline.replace('_', ' ').title()}):**\n{timeline_context}"
    
    if theme_context:
        combined += f"\n\n**Theme Context ({theme.replace('_', ' ').title()}):**\n{theme_context}"
    
    return combined


def scan_for_stereotypes(text: str) -> list[str]:
    """
    Scan story text for potential cultural stereotypes.

    Uses pattern matching to flag content for human review.
    This is a safety net, not a definitive judgment.

    Args:
        text: Story text to analyze

    Returns:
        List of flagged stereotype descriptions (empty if clean)
    """
    text_lower = text.lower()
    flagged: list[str] = []

    for category, patterns in STEREOTYPE_PATTERNS.items():
        for pattern in patterns:
            if pattern in text_lower:
                flagged.append(f"Potential {category} stereotype: '{pattern}'")

    return flagged


def get_culture_fallback_data(culture_slug: str) -> dict:
    """
    Get culture fallback data from database for API response.
    
    Why: Frontend needs to display historical context, traps, and redirects
    to users for transparency and educational value. This enables the
    adaptive UI panels that show users what stereotypes were avoided.
    
    Args:
        culture_slug: Culture identifier (e.g., "viking", "roman")
    
    Returns:
        Dict with fallback_text, traps, redirects.
        Returns empty dict on error (graceful degradation).
    """
    import sqlite3
    import json
    from pathlib import Path
    
    db_path = Path(__file__).parent / "chronicles.db"
    
    try:
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT fallback_text, traps, redirects 
            FROM cultures 
            WHERE id = ?
        """, (culture_slug,))
        
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return {
                "fallback_text": row["fallback_text"],
                "traps": json.loads(row["traps"]) if row["traps"] else [],
                "redirects": json.loads(row["redirects"]) if row["redirects"] else []
            }
    except Exception as e:
        logger.warning(f"Failed to get culture fallback: {e}")
    
    # Graceful degradation: return empty dict
    return {"fallback_text": "", "traps": [], "redirects": []}
