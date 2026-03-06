# 🚀 Implementation Guide - Director Crew

Step-by-step implementation plan for the Director Crew architecture.

---

## 📁 Step 1: Create Directory Structure

```bash
cd Chronicles-Engine/backend

# Create director module
mkdir -p director/crews
mkdir -p director/prompts

# Create __init__.py files
touch director/__init__.py
touch director/crews/__init__.py
touch director/prompts/__init__.py
```

**Result:**
```
backend/
└── director/
    ├── __init__.py
    ├── crews/
    │   └── __init__.py
    └── prompts/
        └── __init__.py
```

---

## 📝 Step 2: Create Visual Bible Schema

**File:** `director/visual_bible.py`

```python
"""
Visual Bible Schema - Comprehensive visual context for crew agents.
"""

from pydantic import BaseModel, Field
from typing import List, Dict, Optional


class CultureVisualElements(BaseModel):
    """Visual elements specific to a culture."""
    architecture: str = Field(..., description="Building styles, materials")
    materials: str = Field(..., description="Primary materials used")
    colors: List[str] = Field(..., description="Color palette (hex or names)")
    symbols: List[str] = Field(..., description="Cultural symbols, icons")
    lighting: str = Field(..., description="Typical lighting style")
    clothing: str = Field(..., description="Clothing styles, garments")


class TimelineTechnology(BaseModel):
    """Technology and social structure for a timeline."""
    technology: List[str] = Field(..., description="Available technologies")
    social_structure: str = Field(..., description="Class structure, hierarchy")
    trade_goods: List[str] = Field(..., description="Common trade items")


class ThemeVisualMotifs(BaseModel):
    """Visual motifs for a theme."""
    visual_symbols: List[str] = Field(..., description="Symbolic imagery")
    color_arc: List[str] = Field(..., description="Color progression")
    mood_progression: str = Field(..., description="Emotional arc")


class CharacterConsistency(BaseModel):
    """Character appearance consistency guidelines."""
    name: str
    age: str
    eyes: str
    hair: str
    build: str
    distinguishing: str
    shots_required: List[Dict[str, str]] = Field(..., description="Required shots")


class SceneBrief(BaseModel):
    """Brief for a specific scene."""
    id: str
    description: str
    location: str
    time: str
    mood: str
    key_props: List[str]
    camera_angles: List[str]


class VisualBible(BaseModel):
    """
    Complete visual context for a story.
    Broadcast to all crew agents.
    """
    # Story identifiers
    story_hash: str
    planner_hash: str
    writer_hash: str
    
    # Context from DB
    culture_context: Dict
    culture_visual_elements: CultureVisualElements
    timeline_context: TimelineTechnology
    theme_context: ThemeVisualMotifs
    
    # Visual rules
    visual_rules: Dict
    character_consistency: Dict[str, CharacterConsistency]
    
    # Briefs for crews
    scene_briefs: List[SceneBrief]
    character_briefs: List[CharacterConsistency]
    theme_brief: Dict
    
    class Config:
        json_schema_extra = {
            "example": {
                "story_hash": "a3f2b8c9...",
                "planner_hash": "x7y8z9...",
                "writer_hash": "p1q2r3...",
                "culture_context": {...},
                "culture_visual_elements": {...},
                "timeline_context": {...},
                "theme_context": {...},
                "visual_rules": {...},
                "character_consistency": {...},
                "scene_briefs": [...],
                "character_briefs": [...],
                "theme_brief": {...}
            }
        }
```

---

## 🎬 Step 3: Create Director Agent

**File:** `director/agent.py`

```python
"""
Director Agent - Sole database fetcher, creates Visual Bible.
"""

import logging
from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from .visual_bible import VisualBible, CultureVisualElements, TimelineTechnology, ThemeVisualMotifs
from .prompts.director_prompt import DIRECTOR_PROMPT
from chain import _call_llm

logger = logging.getLogger("chronicles-director")


class DirectorAgent:
    """
    Director Agent for Chronicles Story Engine.
    
    Responsibilities:
    1. Receive planner_hash and writer_hash
    2. Fetch culture, timeline, theme from DB
    3. Create comprehensive Visual Bible
    4. Broadcast to all crew agents
    """
    
    def __init__(self, db_session: AsyncSession):
        self.db = db_session
    
    async def fetch_culture_context(self, culture_id: str) -> Dict:
        """Fetch culture context from database."""
        # TODO: Implement DB query
        # SELECT * FROM cultures WHERE id = :culture_id
        # SELECT * FROM culture_visual_elements WHERE culture_id = :culture_id
        pass
    
    async def fetch_timeline_context(self, timeline_id: str) -> Dict:
        """Fetch timeline context from database."""
        # TODO: Implement DB query
        # SELECT * FROM timelines WHERE id = :timeline_id
        # SELECT * FROM timeline_technology WHERE timeline_id = :timeline_id
        pass
    
    async def fetch_theme_context(self, theme_id: str) -> Dict:
        """Fetch theme context from database."""
        # TODO: Implement DB query
        # SELECT * FROM themes WHERE id = :theme_id
        # SELECT * FROM theme_visual_motifs WHERE theme_id = :theme_id
        pass
    
    async def create_visual_bible(
        self,
        planner_hash: str,
        writer_hash: str,
        culture: str,
        timeline: str,
        theme: str,
        story_text: str
    ) -> VisualBible:
        """
        Create comprehensive Visual Bible.
        
        Args:
            planner_hash: Hash from Planner agent
            writer_hash: Hash from Writer agent
            culture: Culture enum value
            timeline: Timeline enum value
            theme: Theme enum value
            story_text: Full story narrative
        
        Returns:
            VisualBible object with all context
        """
        logger.info(f"Director creating Visual Bible for {culture}/{timeline}/{theme}")
        
        # Step 1: Fetch all DB context (3 queries)
        culture_data = await self.fetch_culture_context(culture)
        timeline_data = await self.fetch_timeline_context(timeline)
        theme_data = await self.fetch_theme_context(theme)
        
        logger.info(f"DB context fetched: culture={culture}, timeline={timeline}, theme={theme}")
        
        # Step 2: Call LLM to create Visual Bible
        prompt = DIRECTOR_PROMPT.format(
            planner_hash=planner_hash,
            writer_hash=writer_hash,
            culture=culture,
            timeline=timeline,
            theme=theme,
            story_text=story_text,
            culture_data=culture_data,
            timeline_data=timeline_data,
            theme_data=theme_data
        )
        
        visual_bible_json = await _call_llm(
            system="You are the VISUAL DIRECTOR for Chronicles Story Engine.",
            user=prompt,
            max_tokens=4000,
            temperature=0.7
        )
        
        # Step 3: Parse and validate Visual Bible
        visual_bible = VisualBible.model_validate_json(visual_bible_json)
        
        logger.info(f"Visual Bible created: {len(visual_bible.model_dump_json())} bytes")
        
        return visual_bible
```

---

## 📢 Step 4: Create Director Prompt

**File:** `director/prompts/director_prompt.py`

```python
"""
Director Agent Prompt - Creates Visual Bible.
"""

DIRECTOR_PROMPT = """
You are the VISUAL DIRECTOR for Chronicles Story Engine.

Your task is to create a comprehensive VISUAL BIBLE that will be used by all
crew agents (Scene, Character, Theme) to generate consistent, culturally-accurate
visuals.

## INPUT

**Story Blueprint Hash:** {planner_hash}
**Story Narrative Hash:** {writer_hash}
**Culture:** {culture}
**Timeline:** {timeline}
**Theme:** {theme}

**Full Story Text:**
{story_text}

**Cultural Context (from database):**
{culture_data}

**Timeline Context (from database):**
{timeline_data}

**Theme Context (from database):**
{theme_data}

## YOUR TASK

Create a JSON Visual Bible with these sections:

### 1. Story Identifiers
- story_hash (SHA-256 of culture|timeline|theme|seed_idea)
- planner_hash
- writer_hash

### 2. Culture Context
- Include ALL fields from culture_data
- Add visual_elements section with:
  - architecture (building styles, materials)
  - materials (primary materials: wood, stone, metal, etc.)
  - colors (5-7 color palette with hex codes or names)
  - symbols (cultural symbols, religious icons, animals)
  - lighting (typical lighting: firelight, sunlight, etc.)
  - clothing (garment types, fabrics, styles)

### 3. Timeline Context
- Include ALL fields from timeline_data
- Add technology section with:
  - Available technologies (iron smelting, shipbuilding, etc.)
  - Social structure (class hierarchy)
  - Trade goods (common items)

### 4. Theme Context
- Include ALL fields from theme_data
- Add visual_motifs section with:
  - visual_symbols (objects representing the theme)
  - color_arc (color progression through story)
  - mood_progression (emotional arc)

### 5. Visual Rules
- color_palette (5-7 specific colors from culture)
- lighting_style (specific to culture/timeline)
- camera_style (angles, framing preferences)
- character_consistency (for each character):
  - name, age, eyes, hair, build, distinguishing features
  - shots_required (list of required shots)

### 6. Scene Briefs
For each major scene (2-3 total):
- id, description, location, time, mood
- key_props (important objects)
- camera_angles (specific shots)

### 7. Character Briefs
For each character (2-4 total):
- name, role, appearance details
- shots_required (full body, close-up, action, detail)

### 8. Theme Brief
- visual_symbols (3-5 symbols)
- color_arc (start → middle → end colors)
- mood_progression (emotional journey)

## CRITICAL RULES

1. **BE SPECIFIC**: No generic "medieval" or "ancient" - use exact terms
2. **AVOID TRAPS**: Do NOT include items from culture_data.traps
3. **IMPLEMENT REDIRECTS**: DO include items from culture_data.redirects
4. **CONSISTENCY**: All character details must match across sections
5. **COLORS**: Use specific color names/hex codes, not "blue" or "red"
6. **LIGHTING**: Match mood to theme (betrayal = shadows, hope = warm light)

## OUTPUT FORMAT

Output ONLY valid JSON. No markdown, no commentary.

The JSON must match the VisualBible Pydantic schema exactly.
"""
```

---

## 🎨 Step 5: Create Crew Agent Base Class

**File:** `director/crews/base_crew.py`

```python
"""
Base Crew Agent - All crew agents inherit from this.
"""

import logging
from abc import ABC, abstractmethod
from typing import List, Dict, Any

from ..visual_bible import VisualBible
from chain import _call_llm

logger = logging.getLogger("chronicles-crew")


class BaseCrewAgent(ABC):
    """
    Base class for all crew agents.
    
    All crew agents:
    - Receive Visual Bible (NO DB access)
    - Generate images/videos based on brief
    - Return structured output
    """
    
    def __init__(self, visual_bible: VisualBible):
        self.visual_bible = visual_bible
        self.llm_call_count = 0
    
    @abstractmethod
    def get_prompt(self) -> str:
        """Return the prompt for this crew agent."""
        pass
    
    @abstractmethod
    def parse_output(self, llm_output: str) -> Dict[str, Any]:
        """Parse LLM output into structured format."""
        pass
    
    async def generate(self) -> Dict[str, Any]:
        """
        Generate visuals for this crew.
        
        Returns:
            Dict with image/video URLs and metadata
        """
        logger.info(f"{self.__class__.__name__} generating visuals")
        
        # Call LLM
        prompt = self.get_prompt()
        output = await _call_llm(
            system=f"You are the {self.__class__.__name__} for Chronicles Story Engine.",
            user=prompt,
            max_tokens=3000,
            temperature=0.8
        )
        
        self.llm_call_count += 1
        
        # Parse output
        result = self.parse_output(output)
        
        logger.info(f"{self.__class__.__name__} generated {len(result.get('images', []))} images, "
                   f"{len(result.get('videos', []))} videos")
        
        return result
```

---

## 🎭 Step 6: Implement Character Crew Agent

**File:** `director/crews/character_agent.py`

```python
"""
Character Crew Agent - Generates character portraits.
"""

import json
from typing import Dict, Any, List

from .base_crew import BaseCrewAgent
from ..visual_bible import VisualBible

logger = logging.getLogger("chronicles-character-crew")


class CharacterCrewAgent(BaseCrewAgent):
    """
    Character Crew Agent for Chronicles Story Engine.
    
    Generates 2-4 images per character:
    - Full body shot
    - Close-up portrait
    - Action shot
    - Detail shot (hands, costume, etc.)
    """
    
    def __init__(self, visual_bible: VisualBible):
        super().__init__(visual_bible)
    
    def get_prompt(self) -> str:
        """Generate prompt for character image generation."""
        vb = self.visual_bible
        
        # Build character briefs string
        char_briefs = []
        for char_name, char_data in vb.character_consistency.items():
            char_briefs.append(f"""
Character: {char_name}
- Age: {char_data.age}
- Eyes: {char_data.eyes}
- Hair: {char_data.hair}
- Build: {char_data.build}
- Distinguishing: {char_data.distinguishing}
- Required shots: {char_data.shots_required}
""")
        
        prompt = f"""
You are the CHARACTER LEAD for Chronicles Story Engine.

## VISUAL BIBLE CONTEXT

**Culture:** {vb.culture_context.get('name', 'Unknown')}
**Timeline:** {vb.timeline_context.get('era_dates', 'Unknown')}

**Color Palette:** {vb.visual_rules.get('color_palette', [])}
**Lighting Style:** {vb.visual_rules.get('lighting_style', 'Natural')}

**Character Consistency Guidelines:**
{''.join(char_briefs)}

## YOUR TASK

For EACH character, generate image prompts for:
1. Full-body shot (standing, neutral pose, show full costume)
2. Close-up portrait (face, emotional expression matching story)
3. Action shot (from story scene, dynamic pose)
4. Detail shot (hands, costume detail, or distinguishing feature)

## CRITICAL CONSTRAINTS

1. **EYE COLOR**: Must match EXACTLY across all shots
2. **HAIR**: Must match EXACTLY (style, color, length)
3. **DISTINGUISHING FEATURES**: Must appear in appropriate shots
4. **CLOTHING**: Must match culture_visual_elements.clothing
5. **COLORS**: Must use ONLY colors from color_palette
6. **LIGHTING**: Must match lighting_style

## OUTPUT FORMAT

Output ONLY valid JSON:
{{
  "characters": [
    {{
      "name": "Character Name",
      "images": [
        {{
          "type": "full_body",
          "prompt": "Detailed image prompt for image generation API",
          "context": "When/where this shot appears in story"
        }},
        ...
      ]
    }},
    ...
  ]
}}
"""
        return prompt
    
    def parse_output(self, llm_output: str) -> Dict[str, Any]:
        """Parse LLM output into structured format."""
        data = json.loads(llm_output)
        
        result = {
            "images": [],
            "metadata": {
                "llm_calls": self.llm_call_count,
                "characters": len(data.get("characters", []))
            }
        }
        
        for char in data.get("characters", []):
            for img in char.get("images", []):
                result["images"].append({
                    "character": char["name"],
                    "type": img["type"],
                    "prompt": img["prompt"],
                    "context": img.get("context", "")
                })
        
        return result
```

---

## ✅ Step 7: Create Consistency Checker

**File:** `director/consistency_checker.py`

```python
"""
Consistency Checker - Validates all crew outputs.
"""

import logging
from typing import Dict, Any, List

from .visual_bible import VisualBible
from chain import _call_llm

logger = logging.getLogger("chronicles-consistency")


class ConsistencyChecker:
    """
    Validates all crew outputs against Visual Bible.
    
    Checks:
    - Character consistency (eye color, hair, features)
    - Color palette adherence
    - Cultural trap avoidance
    - Redirect implementation
    """
    
    def __init__(self, visual_bible: VisualBible):
        self.visual_bible = visual_bible
    
    async def validate(self, crew_outputs: Dict[str, Any]) -> Dict[str, Any]:
        """
        Validate all crew outputs.
        
        Args:
            crew_outputs: Dict with scene, character, theme outputs
        
        Returns:
            Validation report with approved/rejected items
        """
        logger.info("Consistency Checker validating outputs")
        
        prompt = self._build_validation_prompt(crew_outputs)
        
        output = await _call_llm(
            system="You are the CONSISTENCY CHECKER for Chronicles Story Engine.",
            user=prompt,
            max_tokens=2000,
            temperature=0.5  # Low temperature for consistent validation
        )
        
        # Parse validation report
        report = self._parse_validation_report(output)
        
        logger.info(f"Validation complete: {report['approved_count']} approved, "
                   f"{report['rejected_count']} rejected")
        
        return report
    
    def _build_validation_prompt(self, crew_outputs: Dict[str, Any]) -> str:
        """Build prompt for validation."""
        vb = self.visual_bible
        
        return f"""
You are the CONSISTENCY CHECKER.

## VISUAL BIBLE (GROUND TRUTH)

**Character Consistency:**
{vb.character_consistency}

**Color Palette:**
{vb.visual_rules.get('color_palette', [])}

**Cultural Traps to Avoid:**
{vb.culture_context.get('traps', [])}

**Cultural Redirects to Implement:**
{vb.culture_context.get('redirects', [])}

## CREW OUTPUTS TO VALIDATE

**Scene Outputs:**
{crew_outputs.get('scene', {})}

**Character Outputs:**
{crew_outputs.get('character', {})}

**Theme Outputs:**
{crew_outputs.get('theme', {})}

## YOUR TASK

Validate each output against the Visual Bible:

1. **Character Consistency**: Do all images of Ragnar have steel-gray eyes?
2. **Color Adherence**: Are ONLY palette colors used?
3. **Trap Avoidance**: Are NO traps present (e.g., horned helmets)?
4. **Redirect Implementation**: ARE redirects implemented?

## OUTPUT FORMAT

Output ONLY valid JSON:
{{
  "approved": [
    {{"id": "scene_1_img_1", "reason": "Matches Visual Bible"}}
  ],
  "rejected": [
    {{"id": "char_ragnar_closeup", "reason": "Eye color wrong (blue instead of steel-gray)"}}
  ],
  "approved_count": 15,
  "rejected_count": 1,
  "pass": true
}}
"""
    
    def _parse_validation_report(self, llm_output: str) -> Dict[str, Any]:
        """Parse validation report."""
        import json
        report = json.loads(llm_output)
        report["pass"] = report.get("rejected_count", 0) == 0
        return report
```

---

## 🔧 Step 8: Update main.py Integration

**File:** `main.py` (add to existing)

```python
# Add to imports
from director.agent import DirectorAgent
from director.crews.character_agent import CharacterCrewAgent
from director.crews.scene_agent import SceneCrewAgent
from director.crews.theme_agent import ThemeCrewAgent
from director.consistency_checker import ConsistencyChecker


@app.post("/generate-story-premium")
async def create_story_premium(request: StoryGenerationRequest):
    """
    Premium story generation with Director Crew.
    Generates 15-20 images + 4-5 videos.
    """
    # ... existing story generation (Planner + Writer) ...
    
    # Create Director Agent
    director = DirectorAgent(db_session)
    
    # Create Visual Bible
    visual_bible = await director.create_visual_bible(
        planner_hash=result.planner_hash,
        writer_hash=result.writer_hash,
        culture=request.culture,
        timeline=request.timeline,
        theme=request.theme,
        story_text=result.story
    )
    
    # Run all crews in parallel
    character_crew = CharacterCrewAgent(visual_bible)
    scene_crew = SceneCrewAgent(visual_bible)
    theme_crew = ThemeCrewAgent(visual_bible)
    
    character_outputs, scene_outputs, theme_outputs = await asyncio.gather(
        character_crew.generate(),
        scene_crew.generate(),
        theme_crew.generate()
    )
    
    # Validate consistency
    checker = ConsistencyChecker(visual_bible)
    validation = await checker.validate({
        "character": character_outputs,
        "scene": scene_outputs,
        "theme": theme_outputs
    })
    
    # Return premium response
    return {
        "success": True,
        "tier": "premium",
        "story": result,
        "visuals": {
            "characters": character_outputs,
            "scenes": scene_outputs,
            "theme": theme_outputs
        },
        "validation": validation,
        "visual_bible_hash": hashlib.sha256(
            visual_bible.model_dump_json().encode()
        ).hexdigest()[:16]
    }
```

---

## 📊 Step 9: Database Migration

**File:** `db_setup/migrations/001_add_visual_elements.sql`

```sql
-- Add visual elements tables for Director Crew

-- Culture visual elements
CREATE TABLE IF NOT EXISTS culture_visual_elements (
  culture_id TEXT PRIMARY KEY REFERENCES cultures(id),
  architecture TEXT NOT NULL,
  materials TEXT NOT NULL,
  colors TEXT NOT NULL,  -- JSON array
  symbols TEXT NOT NULL,  -- JSON array
  lighting TEXT NOT NULL,
  clothing TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Timeline technology
CREATE TABLE IF NOT EXISTS timeline_technology (
  timeline_id TEXT PRIMARY KEY REFERENCES timelines(id),
  technology TEXT NOT NULL,  -- JSON array
  social_structure TEXT NOT NULL,
  trade_goods TEXT NOT NULL,  -- JSON array
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Theme visual motifs
CREATE TABLE IF NOT EXISTS theme_visual_motifs (
  theme_id TEXT PRIMARY KEY REFERENCES themes(id),
  visual_symbols TEXT NOT NULL,  -- JSON array
  color_arc TEXT NOT NULL,  -- JSON array
  mood_progression TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_culture_visual ON culture_visual_elements(culture_id);
CREATE INDEX IF NOT EXISTS idx_timeline_tech ON timeline_technology(timeline_id);
CREATE INDEX IF NOT EXISTS idx_theme_motifs ON theme_visual_motifs(theme_id);
```

---

## ✅ Implementation Checklist

### Phase 1: Core Director (Week 1)

- [ ] Create directory structure
- [ ] Create VisualBible schema
- [ ] Implement DirectorAgent
- [ ] Create Director prompt
- [ ] Add DB migration for visual elements
- [ ] Test Director with sample story

**Deliverable:** Director creates Visual Bible

---

### Phase 2: Crew Agents (Week 2)

- [ ] Create BaseCrewAgent
- [ ] Implement CharacterCrewAgent
- [ ] Implement SceneCrewAgent
- [ ] Implement ThemeCrewAgent
- [ ] Test each crew independently

**Deliverable:** All 3 crews generate visuals

---

### Phase 3: Consistency & Integration (Week 3)

- [ ] Implement ConsistencyChecker
- [ ] Integrate with main.py
- [ ] Add `/generate-story-premium` endpoint
- [ ] Add caching (Visual Bible per story_hash)
- [ ] Load testing

**Deliverable:** Premium endpoint working

---

### Phase 4: Polish & Optimization (Week 4)

- [ ] Optimize prompts for cost/latency
- [ ] Add retry logic for failed generations
- [ ] Add quality scoring
- [ ] Add "Director's Commentary" mode
- [ ] Documentation

**Deliverable:** Production-ready system

---

**Total Estimated Time: 3-4 weeks**

---

## 🧪 Testing Strategy

### Unit Tests

```python
# tests/test_director.py

async def test_director_creates_visual_bible():
    """Test Director creates valid Visual Bible."""
    director = DirectorAgent(mock_db)
    vb = await director.create_visual_bible(...)
    assert vb.story_hash is not None
    assert vb.culture_visual_elements is not None
    assert len(vb.character_consistency) > 0

async def test_character_crew_generates_images():
    """Test Character Crew generates correct images."""
    crew = CharacterCrewAgent(mock_visual_bible)
    output = await crew.generate()
    assert len(output["images"]) >= 6  # 2 chars × 3 shots
```

### Integration Tests

```python
# tests/test_director_integration.py

async def test_full_director_crew_flow():
    """Test full flow from story to visuals."""
    response = await client.post("/generate-story-premium", json={
        "seed_idea": "...",
        "culture": "viking",
        "timeline": "high_medieval",
        "theme": "betrayal"
    })
    assert response.status_code == 200
    assert response.json()["tier"] == "premium"
    assert len(response.json()["visuals"]["characters"]["images"]) >= 6
```

---

**Ready to implement! 🚀**
