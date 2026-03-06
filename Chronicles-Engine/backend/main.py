"""
Chronicles Story Engine - FastAPI Application
=============================================
Production-ready REST API for story generation.
"""

import logging
import sys
import hashlib
import asyncio
import anyio
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError, BaseModel

from chain import generate_story
from schemas import (
    StoryRequest, StoryOutput, StoryGenerationRequest,
    StoryGenerationResponse, Culture, Timeline, Theme
)
from config import CONFIG

# Audio service imports
from audio import PollyService, AudioCache, get_voice_for_culture
from tasks import generate_audio_background, get_audio_status

# Image service imports
from image_agent import image_agent

# Context fallback for adaptive UI
from tools import get_culture_fallback_data

# Cache imports
from cache import cache_story, get_cached_story, cache_visuals


# Display name overrides for awkward .title() results
CULTURE_OVERRIDES = {
    "ancient_greek": "Ancient Greece",
    "east_india_company": "East India Company Era",
    "tang_dynasty": "Tang Dynasty China",
    "mali_empire": "Mali Empire",
    "swahili_coast": "Swahili Coast",
}
TIMELINE_OVERRIDES = {
    "post_ww": "Post World War Era",
    "age_of_conflict": "Age of Conflict",
    "classical_antiquity": "Classical Antiquity",
    "age_of_exploration": "Age of Exploration",
}


from logger_config import api_logger as logger


# =============================================================================
# PYDANTIC SCHEMAS
# =============================================================================

class ImageGenerationRequest(BaseModel):
    """Request model for image generation endpoint."""
    story_hash: str
    story_data: Optional[dict] = None  # Optional — looked up from cache if missing




# =============================================================================
# LIFESPAN & APP INITIALIZATION
# =============================================================================


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    logger.info("Starting Chronicles Story Engine API...")
    logger.info(f"Model: {CONFIG.POLLINATIONS_MODEL}")
    logger.info(f"Base URL: {CONFIG.POLLINATIONS_BASE_URL}")
    
    # Initialize audio services
    global polly_service, audio_cache
    polly_service = PollyService()
    audio_cache = AudioCache()
    
    if polly_service.available:
        logger.info("Audio narration enabled (Amazon Polly)")
    else:
        logger.warning("Audio narration disabled (Polly not available)")
    
    yield
    
    logger.info("Shutting down Chronicles Story Engine API...")


app = FastAPI(
    title="Chronicles Story Engine API",
    description="Generate culturally-grounded historical stories with the help of AI",
    version="2.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for frontend components (CSS, JS)
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/", methods=["GET", "HEAD"])
async def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Chronicles Story Engine",
        "version": "2.0.0",
        "endpoints": {
            "health": "GET /",
            "options": "GET /options",
            "generate_story": "POST /generate-story"
        }
    }


@app.get("/health")
async def health_check():
    """Detailed health check with configuration status."""
    return {
        "status": "healthy",
        "model": CONFIG.POLLINATIONS_MODEL,
        "api_configured": bool(CONFIG.POLLINATIONS_API_KEY),
        "rate_limit_tier": "anonymous" if not CONFIG.POLLINATIONS_API_KEY else "authenticated"
    }


@app.get("/options")
async def get_options():
    """Return categorized cultures, timelines, and themes."""
    return {
        "cultures": {
            "Historical": [
                {"value": c.value, "label": CULTURE_OVERRIDES.get(c.value, c.value.replace("_", " ").title())}
                for c in list(Culture)[:22]
            ],
            "Modern / Ideological": [
                {"value": c.value, "label": CULTURE_OVERRIDES.get(c.value, c.value.replace("_", " ").title())}
                for c in list(Culture)[22:26]
            ],
            "Future": [
                {"value": c.value, "label": CULTURE_OVERRIDES.get(c.value, c.value.replace("_", " ").title())}
                for c in list(Culture)[26:]
            ]
        },
        "timelines": {
            "Prehistory & Ancient": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[:6]
            ],
            "Medieval & Early Modern": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[6:12]
            ],
            "Modern": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[12:19]
            ],
            "Contemporary": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[19:22]
            ],
            "Near Future": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[22:27]
            ],
            "Collapse": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[27:31]
            ],
            "Extreme Scale": [
                {"value": t.value, "label": TIMELINE_OVERRIDES.get(t.value, t.value.replace("_", " ").title())}
                for t in list(Timeline)[31:]
            ]
        },
        "themes": {
            "Core": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[:12]
            ],
            "Love & Desire": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[12:17]
            ],
            "Power & Morality": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[17:22]
            ],
            "Psychological": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[22:27]
            ],
            "Survival & Resistance": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[27:30]
            ],
            "Identity & Epistemic": [
                {"value": th.value, "label": th.value.capitalize()}
                for th in list(Theme)[30:]
            ]
        }
    }


# --- Concurrency Limiting ---
# Limit simultaneous story generations to 3 to prevent LLM API rate limits/timeouts.
# Additional requests will wait gracefully in line.
STORY_GENERATION_LIMIT = anyio.CapacityLimiter(3)

@app.post("/generate-story", response_model=StoryGenerationResponse)
async def create_story(request: StoryGenerationRequest):
    """
    Generate a story based on user parameters.

    **Request Body:**
    - `seed_idea`: Core story concept (10-200 characters)
    - `culture`: Culture identifier (e.g., "egyptian")
    - `timeline`: Historical period (e.g., "bronze_age")
    - `theme`: Emotional arc (e.g., "discovery")

    **Response:**
    Complete story with title, setting, characters, and theme reflection.
    """
    try:
        # Validate and convert string inputs to enums
        culture_enum = Culture(request.culture.lower())
        timeline_enum = Timeline(request.timeline.lower())
        theme_enum = Theme(request.theme.lower())

    except ValueError as e:
        logger.warning(f"Invalid parameter in request: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid parameter. Use /options to see valid choices. Error: {str(e)}"
        )

    try:
        # Create validated request object
        story_request = StoryRequest(
            seed_idea=request.seed_idea,
            culture=culture_enum,
            timeline=timeline_enum,
            theme=theme_enum
        )

        logger.info(
            f"Generating story: culture={culture_enum.value}, "
            f"timeline={timeline_enum.value}, theme={theme_enum.value}"
        )

        # Generate story (Async) with concurrency limit lock
        async with STORY_GENERATION_LIMIT:
            result: StoryOutput = await generate_story(story_request)
        
        # Compute story hash for audio caching
        story_hash = hashlib.sha256(
            f"{result.story}:{get_voice_for_culture(culture_enum.value)}".encode()
        ).hexdigest()[:16]

        # Start background audio generation (don't wait)
        if polly_service.available:
            # Build story_data dict for full narration (intro + story + outro)
            story_data = {
                "title": result.title,
                "setting": result.setting,
                "characters": result.characters,
                "story": result.story,
                "theme_reflection": result.theme_reflection,
            }
            
            asyncio.create_task(
                generate_audio_background(
                    story_hash=story_hash,
                    story_data=story_data,  # Full story data for narration
                    culture=culture_enum.value,
                    theme=theme_enum.value,
                    polly_service=polly_service,
                    audio_cache=audio_cache,
                )
            )
            logger.info(f"Background audio generation started for story {story_hash[:8]}...")
        else:
            # Still need story_data for cache even without audio
            story_data = {
                "title": result.title,
                "setting": result.setting,
                "characters": result.characters,
                "story": result.story,
                "theme_reflection": result.theme_reflection,
            }

        # Get culture fallback data for adaptive UI display
        # Why: Frontend shows historical context, traps, and redirects to users
        fallback_data = get_culture_fallback_data(culture_enum.value)

        # Build response
        response = StoryGenerationResponse(
            success=True,
            title=result.title,
            setting=result.setting,
            characters=result.characters,
            story=result.story,
            theme_reflection=result.theme_reflection,
            stereotypes_flagged=result.stereotypes_flagged,
            word_count=len(result.story.split()),
            metadata={
                "culture": culture_enum.value,
                "timeline": timeline_enum.value,
                "theme": theme_enum.value,
                "culture_display": CULTURE_OVERRIDES.get(culture_enum.value, culture_enum.value.replace("_", " ").title()),
                "timeline_display": TIMELINE_OVERRIDES.get(timeline_enum.value, timeline_enum.value.replace("_", " ").title()),
                "theme_display": theme_enum.value.capitalize(),
                "stereotype_severity": "clean" if not result.stereotypes_flagged else ("warning" if len(result.stereotypes_flagged) <= 2 else "review"),
                "story_hash": story_hash,
                "audio_ready": False,  # Will be ready in ~35s

                # === NEW: For Adaptive UI Display ===
                "culture_fallback": fallback_data.get("fallback_text", ""),
                "culture_traps": fallback_data.get("traps", []),
                "culture_redirects": fallback_data.get("redirects", []),
                
                # === NEW: Validation Metrics (Internal Use Only - Phase 1) ===
                # These metrics are for internal logging, A/B testing, and prompt tuning.
                # NOT displayed to users - let the story speak for itself.
                "validation": {
                    "seed_incorporated": result.validation_seed,
                    "theme_clear": result.validation_theme,
                    "quality_score": (result.validation_seed + result.validation_theme) / 2  # 0.0, 0.5, or 1.0
                }
            }
        )

        logger.info(f"Story generated: {result.title} ({response.word_count} words)")

        # Cache story for image/audio consistency
        cache_story(story_hash, story_data, response.metadata)

        return response

    except ValidationError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Validation error: {str(e)}"
        )

    except (TimeoutError, RuntimeError) as e:
        logger.error(f"Story generation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"Story generation failed: {str(e)}"
        )

    except Exception as e:
        logger.exception(f"Unexpected error during story generation: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal server error: {str(e)}"
        )


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc: HTTPException):
    """Custom error response format."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.detail,
            "status_code": exc.status_code
        }
    )


@app.get("/api/audio/status/{story_hash}")
async def get_audio_status_endpoint(story_hash: str):
    """
    Check if audio is ready for a story.
    
    Args:
        story_hash: Story hash from generate-story response
    
    Returns:
        {"ready": bool, "pending": bool}
    """
    status = get_audio_status(story_hash)
    return status


@app.get("/api/audio/{story_hash}")
async def get_audio_file(story_hash: str):
    """
    Download audio file for a story.
    
    Args:
        story_hash: Story hash from generate-story response
    
    Returns:
        MP3 audio file
    """
    audio_data = audio_cache.get(story_hash)
    if not audio_data:
        audio_status = get_audio_status(story_hash)
        if audio_status["pending"]:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail="Audio still generating, please check back in a few seconds"
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Audio not found"
            )
    
    return Response(
        content=audio_data,
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": f"inline; filename={story_hash}.mp3",
            "Content-Length": str(len(audio_data)),
            "Accept-Ranges": "bytes"
        }
    )


@app.post("/api/generate-images")
async def generate_images(request: ImageGenerationRequest):
    """
    Generate AI scene and character images for a story.

    **Request Body:**
    - `story_hash`: Story hash from generate-story response
    - `story_data`: (optional) Full story response — looked up from cache if omitted

    Images are deterministic: same story_hash produces same images.
    LLM visual descriptions are cached per story_hash for instant re-requests.
    """
    try:
        # Resolve story_data from cache or request body
        cached = get_cached_story(request.story_hash)
        if cached:
            story_data = cached["story_data"]
            # Merge metadata from cache into story_data for image gen
            if "metadata" not in story_data and cached.get("metadata"):
                story_data["metadata"] = cached["metadata"]
            cached_visuals = cached.get("visuals")
        elif request.story_data:
            story_data = request.story_data
            cached_visuals = None
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Story {request.story_hash} not found in cache. Send story_data."
            )

        results = await image_agent.generate_all_images(
            story_data,
            request.story_hash,
            cached_visuals=cached_visuals,
        )

        # Cache LLM visuals for future re-requests
        if results.get("_visuals") and cached:
            cache_visuals(request.story_hash, results.pop("_visuals"))
        elif "_visuals" in results:
            results.pop("_visuals")  # Don't send internal data to frontend

        char_count = len(results.get("characters", []))
        source = results.get("setting", {}).get("source", "?")
        logger.info(
            f"Image URLs generated for story {request.story_hash[:8]}...: "
            f"1 setting + {char_count} characters (source: {source})"
        )

        return results

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Image generation failed: {e}")
        return {
            "success": False,
            "error": str(e),
            "setting": None,
            "characters": [],
        }


# =============================================================================
# MAIN ENTRY POINT
# =============================================================================


if __name__ == "__main__":
    import uvicorn
    import codecs
    sys.stdout = codecs.getwriter("utf-8")(sys.stdout.buffer, "strict")

    print("=" * 70)
    print("🚀 Chronicles Story Engine - Starting Server")
    print("=" * 70)
    print(f"\n📡 Server: http://localhost:2000")
    print(f"📚 API Docs: http://localhost:2000/docs")
    print(f"🎯 Endpoint: POST http://localhost:2000/generate-story")
    print(f"🤖 Model: {CONFIG.POLLINATIONS_MODEL}")
    print("\n" + "=" * 70 + "\n")

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=2000,
        reload=True,
        log_level="info"
    )
