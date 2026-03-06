"""
Server-side story cache.

Caches writer agent output (story_data + metadata + LLM visuals)
keyed by story_hash. Both image and audio APIs pull from this
cache for consistency and to avoid redundant LLM calls.
"""

import time
import logging
from collections import OrderedDict
from typing import Optional

logger = logging.getLogger("chronicles-cache")

# =============================================================================
# LRU Story Cache
# =============================================================================
# In-memory OrderedDict with LRU eviction.
# Max 50 stories (~1MB). Lost on server restart (acceptable for dev/demo).
# For production, upgrade to SQLite or Redis.
# =============================================================================

STORY_CACHE: OrderedDict[str, dict] = OrderedDict()
MAX_CACHE_SIZE = 50


def cache_story(story_hash: str, story_data: dict, metadata: dict) -> None:
    """Cache story data keyed by hash. LRU eviction at limit."""
    STORY_CACHE[story_hash] = {
        "story_data": story_data,
        "metadata": metadata,
        "visuals": None,        # LLM visual descriptions (cached after first image gen)
        "created_at": time.time(),
    }
    while len(STORY_CACHE) > MAX_CACHE_SIZE:
        STORY_CACHE.popitem(last=False)
    logger.info(f"Story cached: {story_hash[:8]}... ({len(STORY_CACHE)} in cache)")


def get_cached_story(story_hash: str) -> Optional[dict]:
    """Retrieve cached story data. Returns None if not found."""
    entry = STORY_CACHE.get(story_hash)
    if entry:
        STORY_CACHE.move_to_end(story_hash)  # LRU touch
        return entry
    return None


def cache_visuals(story_hash: str, visuals: dict) -> None:
    """Cache LLM visual descriptions alongside story data."""
    entry = STORY_CACHE.get(story_hash)
    if entry:
        entry["visuals"] = visuals
        logger.debug(f"Visuals cached for story {story_hash[:8]}...")
