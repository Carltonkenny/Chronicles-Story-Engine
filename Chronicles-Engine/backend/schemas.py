"""
Chronicles Story Engine - Data Schemas
=======================================
Pydantic models for request/response validation.

All enums now include 30 cultures, 30 timelines, 34 themes.
Frontend loads these dynamically via /options endpoint.
"""

from pydantic import BaseModel, Field
from enum import Enum


class Timeline(str, Enum):
    """
    Historical periods available for stories.
    30 timelines from Paleolithic to Entropy Wars.
    """
    # Prehistory & Ancient (6)
    PALEOLITHIC = "paleolithic"
    NEOLITHIC = "neolithic"
    EARLY_BRONZE_AGE = "early_bronze_age"
    LATE_BRONZE_AGE = "late_bronze_age"
    IRON_AGE = "iron_age"
    CLASSICAL_ANTIQUITY = "classical_antiquity"
    
    # Medieval & Early Modern (6)
    LATE_ANTIQUITY = "late_antiquity"
    EARLY_MEDIEVAL = "early_medieval"
    HIGH_MEDIEVAL = "high_medieval"
    EARLY_MODERN = "early_modern"
    INDUSTRIAL_REVOLUTION = "industrial_revolution"
    AGE_OF_EXPLORATION = "age_of_exploration"
    
    # Modern (7)
    AGE_OF_CONFLICT = "age_of_conflict"
    WORLD_WAR_ERA = "world_war_era"
    POST_WW = "post_ww"
    COLD_WAR = "cold_war"
    GLOBALIZATION = "globalization"
    INTERNET_AGE = "internet_age"
    DIGITAL_AGE = "digital_age"
    
    # Contemporary (3)
    SURVEILLANCE_ERA = "surveillance_era"
    POLARIZATION_ERA = "polarization_era"
    POST_APOCALYPTIC = "post_apocalyptic"
    
    # Near Future (5)
    AI_HEGEMONY = "ai_hegemony"
    CLIMATE_MIGRATION = "climate_migration"
    BIOENGINEERING_AGE = "bioengineering_age"
    DIGITAL_FEUDALISM = "digital_feudalism"
    SYNTHETIC_REALITY = "synthetic_reality"
    
    # Collapse (4)
    SYSTEMIC_COLLAPSE = "systemic_collapse"
    CITY_STATE_WORLD = "city_state_world"
    ECO_COLLAPSE = "eco_collapse"
    POST_COLLAPSE_TRIBAL = "post_collapse_tribal"
    
    # Extreme Scale (4)
    INTERPLANETARY_FRONTIER = "interplanetary_frontier"
    STAR_ENGINEERING_ERA = "star_engineering_era"
    INTERSTELLAR_EXODUS = "interstellar_exodus"
    ENTROPY_WARS = "entropy_wars"


class Culture(str, Enum):
    """
    Cultural settings for stories.
    30 cultures from Historical to Future/Space.
    """
    # Historical (22)
    ROMAN = "roman"
    ANCIENT_GREEK = "ancient_greek"
    EGYPTIAN = "egyptian"
    VIKING = "viking"
    JAPANESE = "japanese"
    PERSIAN = "persian"
    AZTEC = "aztec"
    CELTIC = "celtic"
    MUGHAL = "mughal"
    MAURYAN = "mauryan"
    CHOLA = "chola"
    OTTOMAN = "ottoman"
    BYZANTINE = "byzantine"
    TANG_DYNASTY = "tang_dynasty"
    MALI_EMPIRE = "mali_empire"
    SWAHILI_COAST = "swahili_coast"
    YORUBA = "yoruba"
    MAYA = "maya"
    ANDEAN = "andean"
    POLYNESIAN = "polynesian"
    MESOPOTAMIAN = "mesopotamian"
    EAST_INDIA_COMPANY = "east_india_company"
    
    # Modern/Ideological (4)
    NAZI_GERMANY = "nazi_germany"
    SOVIET_UNION = "soviet_union"
    BRITISH_EMPIRE = "british_empire"
    SPANISH_EMPIRE = "spanish_empire"
    
    # Future (4)
    MEGA_OLIGARCHY = "mega_oligarchy"
    EGALITARIAN_ZEALOTS = "egalitarian_zealots"
    BIOLOGICAL_CASTE = "biological_caste"
    NOMADIC_SURVIVORS = "nomadic_survivors"


class Theme(str, Enum):
    """
    Emotional arcs for stories.
    34 themes across 6 categories.
    """
    # Core (12)
    AMBITION = "ambition"
    BETRAYAL = "betrayal"
    FORGIVENESS = "forgiveness"
    GROWTH = "growth"
    LOSS = "loss"
    REDEMPTION = "redemption"
    RIVALRY = "rivalry"
    SACRIFICE = "sacrifice"
    DISCOVERY = "discovery"
    ENDURANCE = "endurance"
    HOPE = "hope"
    REGRET = "regret"
    
    # Love & Desire (5)
    LOVE = "love"
    DESIRE = "desire"
    FORBIDDEN_LOVE = "forbidden_love"
    JEALOUSY = "jealousy"
    HEARTBREAK = "heartbreak"
    
    # Power & Morality (5)
    POWER = "power"
    CORRUPTION = "corruption"
    JUSTICE = "justice"
    LOYALTY = "loyalty"
    DUTY = "duty"
    
    # Psychological (5)
    OBSESSION = "obsession"
    REVENGE = "revenge"
    DECEPTION = "deception"
    FAITH = "faith"
    HUBRIS = "hubris"
    
    # Survival & Resistance (3)
    SURVIVAL = "survival"
    RESISTANCE = "resistance"
    FREEDOM = "freedom"
    
    # Identity & Place (3)
    EXILE = "exile"
    IDENTITY = "identity"
    LEGACY = "legacy"

    # Epistemic (4)
    TRUTH = "truth"
    MEMORY = "memory"
    IGNORANCE = "ignorance"
    WONDER = "wonder"


class StoryRequest(BaseModel):
    """User input for story generation."""
    seed_idea: str = Field(
        min_length=10,
        max_length=200,
        description="Core story concept"
    )
    timeline: Timeline
    culture: Culture
    theme: Theme

    class Config:
        use_enum_values = False


class StoryOutput(BaseModel):
    """Generated story output."""
    title: str = Field(min_length=1, description="Story title")
    setting: str = Field(min_length=10, description="Provide a top-tier, highly evocative paragraph describing the setting. Include sensory details, lighting, atmosphere, and deep lore. Minimum 4 sentences.")
    characters: list[str] = Field(default_factory=list, description="List of characters")
    story: str = Field(min_length=50, description="The story narrative")
    theme_reflection: str = Field(default="", min_length=0, description="Theme reflection")
    stereotypes_flagged: list[str] = Field(default_factory=list, description="Flagged stereotypes")
    # Validation metrics (Phase 1 - Internal use only)
    validation_seed: bool = Field(default=True, description="Seed incorporated in blueprint")
    validation_theme: bool = Field(default=True, description="Theme demonstrated")


class StoryGenerationRequest(BaseModel):
    """API request model for story generation endpoint."""
    seed_idea: str = Field(min_length=10, max_length=200)
    culture: str
    timeline: str
    theme: str


class StoryGenerationResponse(BaseModel):
    """API response model for story generation endpoint."""
    success: bool
    title: str
    setting: str
    characters: list[str]
    story: str
    theme_reflection: str
    stereotypes_flagged: list[str]
    word_count: int
    metadata: dict
