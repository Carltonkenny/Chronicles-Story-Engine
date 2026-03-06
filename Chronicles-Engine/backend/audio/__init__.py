"""
Audio service module for Amazon Polly TTS integration.

Provides emotional voice narration with cultural accent matching.
"""

from .polly_service import PollyService, get_voice_for_culture
from .ssml_generator import generate_ssml, generate_ssml_rule_based
from .cache import AudioCache

__all__ = [
    "PollyService",
    "get_voice_for_culture",
    "generate_ssml",
    "generate_ssml_rule_based",
    "AudioCache",
]
