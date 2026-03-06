"""
Chronicles Story Engine - Root Chain Module
===========================================
Re-export from backend for backward compatibility.
"""

import sys
import os

# Add backend to path
backend_path = os.path.join(os.path.dirname(__file__), "Chronicles-Engine", "backend")
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

# Re-export key functions
from chain import generate_story
from schemas import StoryRequest, StoryOutput, Culture, Timeline, Theme
from config import CONFIG

__all__ = ["generate_story", "StoryRequest", "StoryOutput", "Culture", "Timeline", "Theme", "CONFIG"]
