"""
Chronicles Story Engine - Configuration
=======================================
Centralized configuration management.
"""

from dataclasses import dataclass
import os
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Config:
    """Application configuration loaded from environment variables."""

    # Pollinations AI Configuration
    # Model: gemini-fast - Free tier, 3.8K rate limit, high output limit (~4000+ chars)
    # Alternatives: deepseek (300 rate, $0.57/M), grok (good but gemini-fast is better value)
    POLLINATIONS_BASE_URL: str = "https://gen.pollinations.ai/v1/chat/completions"
    POLLINATIONS_MODEL: str = os.getenv("POLLINATIONS_MODEL", "gemini-fast")

    # Optional: For authenticated access (higher rate limits)
    POLLINATIONS_API_KEY: str = os.getenv("POLLINATIONS_API_KEY", "")

    # Story Generation Constraints
    MAX_STORY_WORDS: int = 800
    MIN_STORY_WORDS: int = 350

    # Agent Temperature Settings
    # Planner benefits from high creativity (0.92), Writer needs structural stability (0.75)
    PLANNER_TEMPERATURE: float = 0.92
    WRITER_TEMPERATURE: float = 0.75

    # Token budgets for agents
    # Planner needs ~2200-2800 tokens for complete blueprint JSON (structure overhead + detailed fields)
    # Increased from 1600 → 2800 → 3500 to prevent truncation
    PLANNER_MAX_TOKENS: int = 3500
    WRITER_MAX_TOKENS: int = 3000

    # API Timeouts (seconds) - Pollinations can take 60-90s per call
    REQUEST_TIMEOUT: int = 120
    MAX_RETRIES: int = 2

    # Amazon Polly Configuration
    AWS_REGION: str = os.getenv("AWS_REGION", "ap-southeast-1")
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")

    # Supabase Configuration (Optional for permanent storage)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")

    def validate(self) -> None:
        """Validate configuration before application starts."""
        if not self.POLLINATIONS_MODEL:
            raise ValueError("POLLINATIONS_MODEL must be set in .env file")

    @property
    def headers(self) -> dict:
        """Return request headers for API calls."""
        headers = {"Content-Type": "application/json"}
        if self.POLLINATIONS_API_KEY:
            headers["Authorization"] = f"Bearer {self.POLLINATIONS_API_KEY}"
        return headers


CONFIG = Config()
CONFIG.validate()
