# 🎬 Chronicles Director Crew Architecture

**Multi-Agent Visual Generation System**

---

## 📋 Executive Summary

This document describes a **multi-agent crew architecture** for generating rich, consistent visual content (images + videos) for Chronicles stories.

**Key Innovation:** A **Director Agent** fetches all database context once, creates a comprehensive **Visual Bible**, and broadcasts it to all crew agents. This eliminates redundant database queries while ensuring perfect consistency.

---

## 🎯 Architecture Overview

### Current System (4 LLM Calls)

```
User Request
    │
    ├──► PLANNER LLM ────────┐
    │    (story blueprint)   │
    │                        │
    ├──► WRITER LLM ─────────┤
    │    (narrative)         │
    │                        │
    ├──► IMAGE LLM ──────────┤──► 4 images
    │    (visuals)           │
    │                        │
    └──► SSML LLM ───────────┘──► Audio narration
         (prosody)
```

**Total:** 4 LLM calls | ~25s latency | ~$0.10/story

---

### Director Crew System (8 LLM Calls)

```
User Request
    │
    ▼
┌─────────────┐
│  PLANNER    │ LLM #1 (NO DB)
│  (blueprint)│
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   WRITER    │ LLM #2 (NO DB)
│  (narrative)│
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────┐
│         DIRECTOR                        │ LLM #3
│  • Fetches DB (culture+timeline+theme)  │
│  • Creates Visual Bible (5-10KB JSON)   │
│  • Broadcasts to all crews              │
└──────────────┬──────────────────────────┘
               │
               │ Visual Bible
               │
         ┌─────┴─────┬─────────────┐
         │           │             │
         ▼           ▼             ▼
    ┌─────────┐ ┌──────────┐ ┌──────────┐
    │ SCENE   │ │CHARACTER │ │  THEME   │
    │ CREW    │ │ CREW     │ │  CREW    │
    │ LLM #4  │ │ LLM #5-6 │ │ LLM #7   │
    │ (NO DB) │ │ (NO DB)  │ │ (NO DB)  │
    └─────────┘ └──────────┘ └──────────┘
         │           │             │
         └───────────┴─────────────┘
                     │
                     ▼
            ┌─────────────────┐
            │  CONSISTENCY    │ LLM #8
            │  CHECKER        │
            └─────────────────┘
```

**Total:** 8 LLM calls | ~60s latency | ~$0.20/story

**Output:** 15-20 images + 4-5 videos (vs. 4 images currently)

---

## 🧠 Design Philosophy

### Separation of Concerns

| Agent | Responsibility | DB Access? | Why |
|-------|---------------|------------|-----|
| **PLANNER** | Story structure | ❌ NO | Pure creativity, no historical constraints |
| **WRITER** | Narrative prose | ❌ NO | LLM already trained on historical fiction |
| **DIRECTOR** | Visual accuracy | ✅ YES | Sole context expert, ensures consistency |
| **CREWS** | Image/video generation | ❌ NO | Receive complete Visual Bible |

### Why This Works

1. **Planner/Writer don't need DB** - They create fiction, not history essays. LLMs are already trained on historical content.

2. **Director MUST fetch DB** - Visual accuracy requires specific details (clothing styles, architecture, symbols, colors).

3. **Crews don't fetch DB** - All context embedded in Visual Bible. Zero redundancy.

---

## 📊 Visual Bible Specification

### Structure (5-10KB JSON)

```json
{
  "story_hash": "a3f2b8c9d4e5f6...",
  "planner_hash": "x7y8z9...",
  "writer_hash": "p1q2r3...",
  
  "culture_context": {
    "id": "viking",
    "name": "Viking Age Scandinavia",
    "fallback_text": "Full 4 paragraphs of historical context...",
    "traps": [
      "horned helmets",
      "barbarian tribe",
      "pure raider image",
      "rape and pillage"
    ],
    "redirects": [
      "focus on trade networks reaching Baghdad",
      "show thing assembly democratic system",
      "women's legal property rights",
      "skald poets"
    ],
    "visual_elements": {
      "architecture": "curved oak timber beams, ship-hull construction, stave churches",
      "materials": "oak wood, iron, wool, leather, fur",
      "colors": "woad blue, madder red, undyed brown, iron gray, blood red",
      "symbols": "Thor's hammer (Mjölnir), ravens (Huginn/Muninn), dragon heads, Valknut",
      "lighting": "firelight, long shadows, dramatic contrast, aurora borealis",
      "clothing": "tunics, cloaks with brooches, arm rings, practical layers"
    }
  },
  
  "timeline_context": {
    "id": "high_medieval",
    "name": "High Medieval",
    "era_dates": "1000-1300 CE",
    "fallback_text": "Full historical context...",
    "technology": "iron smelting, shipbuilding, chainmail, crossbows",
    "social_structure": "jarls (nobles), karls (freemen), thralls (slaves)",
    "trade_goods": "furs, amber, iron, slaves, Arabic silver, silk"
  },
  
  "theme_context": {
    "id": "betrayal",
    "name": "Betrayal",
    "craft_notes": "Betrayal requires setup (trust), turning point (discovery), and aftermath (consequences). Show through physical actions, not internal monologue.",
    "emotional_requirements": "tension, suspicion, devastating reveal, cold resolution",
    "visual_motifs": "broken oaths (twisted rings), hidden weapons, averted eyes, shadows"
  },
  
  "visual_rules": {
    "color_palette": ["steel blue (#4682B4)", "blood red (#8B0000)", "iron gray (#708090)", "firelight orange (#FF4500)"],
    "lighting_style": "chiaroscuro, dramatic firelight, long shadows",
    "camera_style": "low angles for epic framing, dutch angles for tension",
    "character_consistency": {
      "Ragnar": {
        "age": "mid-40s",
        "eyes": "steel-gray, deep-set under furrowed brows",
        "hair": "salt-and-pepper, thick warrior braids to shoulders",
        "build": "tall, broad-shouldered, muscular but weathered",
        "distinguishing": "jagged scar left temple to cheekbone"
      },
      "Astrid": {
        "age": "late-30s",
        "eyes": "ice-blue, sharp and calculating",
        "hair": "raven black, single long braid with silver beads",
        "build": "lean, athletic, deceptively strong",
        "distinguishing": "silver arm ring (never removed)"
      }
    }
  },
  
  "scene_briefs": [
    {
      "id": "scene_1",
      "description": "Longhouse interior - Ragnar discovers betrayal",
      "location": "trading post longhouse",
      "time": "dusk",
      "mood": "tense, claustrophobic",
      "key_props": ["parchment with runes", "scattered Arabic coins", "drinking horns"],
      "camera_angles": ["low angle on Ragnar", "over-the-shoulder on parchment", "wide shot of longhouse"]
    },
    {
      "id": "scene_2",
      "description": "Dock confrontation - final reckoning",
      "location": "frozen harbor, Viking longship",
      "time": "dawn",
      "mood": "cold, decisive",
      "key_props": ["longship with dragon head", "frozen ropes", "breath visible in cold air"],
      "camera_angles": ["extreme wide on ship", "close-up on faces", "low angle on raised weapon"]
    }
  ],
  
  "character_briefs": [
    {
      "name": "Ragnar Frostskjold",
      "role": "protagonist, merchant",
      "shots_required": [
        {"type": "full_body", "context": "standing at dock, cloak billowing"},
        {"type": "close_up", "context": "discovering betrayal, face in shadow"},
        {"type": "action", "context": "confronting betrayer, weapon drawn"}
      ]
    },
    {
      "name": "Astrid Ironhand",
      "role": "antagonist, business partner",
      "shots_required": [
        {"type": "full_body", "context": "across table from Ragnar, calculating"},
        {"type": "close_up", "context": "subtle smirk, hand on hidden dagger"},
        {"type": "action", "context": "backed against ship, cornered"}
      ]
    }
  ],
  
  "theme_brief": {
    "visual_symbols": [
      "broken oath ring (twisted silver)",
      "ravens watching (Huginn/Muninn as witnesses)",
      "ice cracking (metaphor for broken trust)"
    ],
    "color_arc": "warm firelight (trust) → cold blue (betrayal) → steel gray (resolution)",
    "mood_progression": "tension → shock → cold fury"
  }
}
```

---

## 🎭 Agent Specifications

### 1. DIRECTOR Agent

**File:** `director/agent.py`

**Purpose:** Sole database fetcher, creates Visual Bible

**LLM Calls:** 1-2

**Latency:** 15-20s

**Input:**
- `planner_hash` (from Planner)
- `writer_hash` (from Writer)
- `culture` (enum value)
- `timeline` (enum value)
- `theme` (enum value)

**Database Fetches:**
```python
culture_data = await db.fetch("cultures", culture)
timeline_data = await db.fetch("timelines", timeline)
theme_data = await db.fetch("themes", theme)
```

**Output:** Visual Bible (JSON, 5-10KB)

**Prompt Template:**
```
You are the VISUAL DIRECTOR for Chronicles Story Engine.

Your task:
1. Analyze the story blueprint (planner_hash: {hash})
2. Analyze the full narrative (writer_hash: {hash})
3. Fetch historical context from database for:
   - Culture: {culture}
   - Timeline: {timeline}
   - Theme: {theme}
4. Create a comprehensive VISUAL BIBLE that includes:
   - Color palette specific to this culture/era
   - Lighting style matching the theme's mood
   - Character consistency guidelines (eye color, hair, distinguishing features)
   - Scene briefs with camera angles
   - Theme symbols and visual motifs
   - Cultural traps to avoid (stereotypes)
   - Redirects (what to show instead)

The Visual Bible will be broadcast to all crew agents.
It must be COMPLETE (no crew needs to fetch DB) and CONSISTENT (no contradictions).

Output: JSON Visual Bible
```

---

### 2. SCENE Crew Agent

**File:** `director/crews/scene_agent.py`

**Purpose:** Generate scene/location images and videos

**LLM Calls:** 1-2

**Latency:** 15-20s (parallel with other crews)

**Input:** Visual Bible

**Output:** 5 images + 2-3 videos

**Prompt Template:**
```
You are the SCENE LEAD for Chronicles Story Engine.

Visual Bible received:
- Culture: {culture_context.name}
- Timeline: {timeline_context.era_dates}
- Color palette: {visual_rules.color_palette}
- Lighting style: {visual_rules.lighting_style}

Scene briefs to generate:
{scene_briefs}

For EACH scene brief:
1. Generate 1 wide establishing shot (video, 10s)
2. Generate 2 detail shots (images, different angles)
3. Generate 1 mood/atmosphere shot (video, 5s)

CRITICAL CONSTRAINTS:
- Use ONLY the color palette provided
- Match lighting style exactly
- Include cultural markers from visual_elements
- AVOID all traps listed in culture_context.traps
- IMPLEMENT redirects from culture_context.redirects

Output: List of image/video URLs with metadata
```

---

### 3. CHARACTER Crew Agent

**File:** `director/crews/character_agent.py`

**Purpose:** Generate character portraits (multiple angles per character)

**LLM Calls:** 2-3

**Latency:** 20-30s (parallel with other crews)

**Input:** Visual Bible

**Output:** 6-12 images (2-4 per character)

**Prompt Template:**
```
You are the CHARACTER LEAD for Chronicles Story Engine.

Visual Bible received:
- Culture: {culture_context.name}
- Clothing style: {culture_context.visual_elements.clothing}
- Color palette: {visual_rules.color_palette}

Character consistency guidelines:
{character_consistency}

Character briefs to generate:
{character_briefs}

For EACH character:
1. Generate 1 full-body shot (standing, neutral pose)
2. Generate 1 close-up portrait (face, emotional expression)
3. Generate 1 action shot (from scene, dynamic pose)
4. Generate 1 detail shot (hands, costume, distinguishing feature)

CRITICAL CONSTRAINTS:
- Maintain EXACT eye color across all shots
- Maintain EXACT hair style/color across all shots
- Maintain EXACT distinguishing features across all shots
- Clothing must match culture_context.visual_elements.clothing
- Colors must match visual_rules.color_palette

Output: List of character image URLs with metadata
```

---

### 4. THEME Crew Agent

**File:** `director/crews/theme_agent.py`

**Purpose:** Generate thematic/symbolic imagery and mood videos

**LLM Calls:** 1

**Latency:** 10-15s (parallel with other crews)

**Input:** Visual Bible

**Output:** 1-2 videos + 2-3 symbolic images

**Prompt Template:**
```
You are the THEME LEAD for Chronicles Story Engine.

Visual Bible received:
- Theme: {theme_context.name}
- Emotional requirements: {theme_context.emotional_requirements}
- Visual symbols: {theme_brief.visual_symbols}
- Color arc: {theme_brief.color_arc}
- Mood progression: {theme_brief.mood_progression}

Generate:
1. Opening mood video (10s, establishes theme visually)
2. Symbol montage (3 images, each showing a different symbol)
3. Closing reflection video (10s, theme resolution)

CRITICAL CONSTRAINTS:
- Color grading must follow color_arc progression
- Symbols must be subtle, not on-the-nose
- Mood must match emotional_requirements
- Avoid literal interpretations (show through metaphor)

Output: List of video/image URLs with metadata
```

---

### 5. CONSISTENCY Checker Agent

**File:** `director/consistency_checker.py`

**Purpose:** Validate all outputs for contradictions

**LLM Calls:** 1

**Latency:** 5-10s

**Input:** All crew outputs + Visual Bible

**Output:** Approved/rejected with feedback

**Prompt Template:**
```
You are the CONSISTENCY CHECKER for Chronicles Story Engine.

Your task:
1. Compare all character images against character_consistency guidelines
2. Compare all scene images against visual_rules
3. Check for contradictions between outputs
4. Verify cultural traps were avoided
5. Verify redirects were implemented

Visual Bible: {visual_bible}
Scene outputs: {scene_outputs}
Character outputs: {character_outputs}
Theme outputs: {theme_outputs}

Report:
- ✅ Approved items (match Visual Bible)
- ⚠️ Minor issues (note inconsistencies)
- ❌ Rejected items (contradict Visual Bible, must regenerate)

Output: JSON validation report
```

---

## ⚡ Performance Analysis

### Latency Breakdown

| Stage | Sequential | Parallel |
|-------|------------|----------|
| Planner (LLM #1) | 10-15s | 10-15s |
| Writer (LLM #2) | 10-15s | 10-15s |
| Director (LLM #3 + 3 DB) | 15-20s | 15-20s |
| Scene Crew (LLM #4) | 15-20s | 15-20s |
| Character Crew (LLM #5-6) | 20-30s | 20-30s |
| Theme Crew (LLM #7) | 10-15s | 10-15s |
| Consistency (LLM #8) | 5-10s | 5-10s |
| **TOTAL** | **85-125s** | **60-90s** |

**Recommendation:** Run all crews in parallel (right column)

---

### Cost Analysis

| Component | LLM Calls | Tokens (avg) | Cost (@$0.002/1K) |
|-----------|-----------|--------------|-------------------|
| Planner | 1 | 8K | $0.02 |
| Writer | 1 | 12K | $0.03 |
| Director | 1-2 | 10K | $0.02 |
| Scene Crew | 1-2 | 8K | $0.02 |
| Character Crew | 2-3 | 12K | $0.03 |
| Theme Crew | 1 | 6K | $0.01 |
| Consistency | 1 | 8K | $0.02 |
| **TOTAL** | **8-11** | **~64K** | **~$0.15-0.22** |

**VS. Current (4 LLM): ~$0.10**

**Increase: 1.5-2.2× cost** (but 4-5× more output)

---

## 🗄️ Database Schema Requirements

### Existing Tables (Already Created)

```sql
-- Cultures table (already exists)
CREATE TABLE cultures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  fallback_text TEXT,
  traps TEXT,  -- JSON array
  redirects TEXT  -- JSON array
);

-- Timelines table (already exists)
CREATE TABLE timelines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  fallback_text TEXT,
  era_dates TEXT
);

-- Themes table (already exists)
CREATE TABLE themes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  craft_notes TEXT
);
```

### New Tables (For Visual Bible Enhancement)

```sql
-- Culture visual elements (NEW)
CREATE TABLE culture_visual_elements (
  culture_id TEXT PRIMARY KEY REFERENCES cultures(id),
  architecture TEXT,
  materials TEXT,
  colors TEXT,  -- JSON array
  symbols TEXT,  -- JSON array
  lighting TEXT,
  clothing TEXT
);

-- Timeline technology (NEW)
CREATE TABLE timeline_technology (
  timeline_id TEXT PRIMARY KEY REFERENCES timelines(id),
  technology TEXT,  -- JSON array
  social_structure TEXT,
  trade_goods TEXT  -- JSON array
);

-- Theme visual motifs (NEW)
CREATE TABLE theme_visual_motifs (
  theme_id TEXT PRIMARY KEY REFERENCES themes(id),
  visual_symbols TEXT,  -- JSON array
  color_arc TEXT,  -- JSON array
  mood_progression TEXT  -- JSON array
);
```

---

## 📁 File Structure

```
Chronicles-Engine/
└── backend/
    └── director/
        ├── __init__.py
        ├── agent.py              # Director agent (DB fetcher)
        ├── visual_bible.py       # Visual Bible schema/validation
        ├── crews/
        │   ├── __init__.py
        │   ├── scene_agent.py    # Scene/location generation
        │   ├── character_agent.py # Character portraits
        │   └── theme_agent.py    # Theme/symbol generation
        ├── consistency_checker.py # Validation agent
        └── prompts/
            ├── director_prompt.py
            ├── scene_prompt.py
            ├── character_prompt.py
            └── theme_prompt.py
```

---

## 🎯 Implementation Phases

### Phase 1: Director Core (MVP)

- [ ] Create `director/agent.py`
- [ ] Implement Visual Bible schema
- [ ] Add DB fetch methods
- [ ] Test with 1 crew agent (Character)

**Deliverable:** Director + Character Crew working

---

### Phase 2: Full Crew

- [ ] Implement Scene Crew Agent
- [ ] Implement Theme Crew Agent
- [ ] Add parallel execution
- [ ] Add caching (Visual Bible per story_hash)

**Deliverable:** All 3 crews working in parallel

---

### Phase 3: Consistency & Polish

- [ ] Implement Consistency Checker
- [ ] Add retry logic for failed generations
- [ ] Add quality scoring
- [ ] Optimize prompts for cost/latency

**Deliverable:** Production-ready system

---

### Phase 4: Premium Features

- [ ] Add video generation (RunwayML, Pika)
- [ ] Add 3D character models
- [ ] Add animated storyboards
- [ ] Add "Director's Commentary" mode

**Deliverable:** Premium tier ($0.50/story)

---

## 🔧 Configuration

### Environment Variables

```env
# Director Configuration
DIRECTOR_MAX_TOKENS=4000
DIRECTOR_TEMPERATURE=0.7
DIRECTOR_TIMEOUT=30

# Crew Configuration
CREW_PARALLEL_LIMIT=3  # Max concurrent crew agents
CREW_RETRY_LIMIT=2
CREW_TIMEOUT=45

# Visual Bible Configuration
VISUAL_BIBLE_CACHE_TTL=86400  # 24 hours
VISUAL_BIBLE_MAX_SIZE=10240  # 10KB

# Database Configuration
DB_CONNECTION_POOL_SIZE=10
DB_QUERY_TIMEOUT=5
```

---

## 📊 Metrics to Track

| Metric | Target | Why |
|--------|--------|-----|
| Visual Bible size | <10KB | Keep broadcast efficient |
| Crew parallelism | 3+ concurrent | Minimize latency |
| Consistency pass rate | >90% | Quality control |
| DB query time | <5s total | Director bottleneck |
| Total latency | <90s | User experience |
| Cost per story | <$0.25 | Profitability |

---

## 🚀 Next Steps

1. **Create directory structure:**
   ```bash
   mkdir -p Chronicles-Engine/backend/director/crews
   mkdir -p Chronicles-Engine/backend/director/prompts
   ```

2. **Implement Director Agent:**
   - Start with `director/agent.py`
   - Add Visual Bible schema
   - Test DB fetches

3. **Implement Character Crew:**
   - Start with `director/crews/character_agent.py`
   - Test with sample Visual Bible

4. **Test end-to-end:**
   - User request → Planner → Writer → Director → Character Crew → Output

5. **Iterate and expand:**
   - Add Scene Crew
   - Add Theme Crew
   - Add Consistency Checker

---

## 📝 Discussion Notes

### Key Decisions Made

1. **Director is sole DB fetcher** - Eliminates 21 redundant queries
2. **Planner/Writer don't fetch DB** - Zero measurable benefit for fiction
3. **Crews get Visual Bible only** - No DB access needed
4. **Parallel crew execution** - 60s vs 90s latency
5. **Visual Bible cached per story_hash** - Avoids regeneration

### Open Questions

1. **Should videos be premium-only?** (10× cost vs images)
2. **How many images is too many?** (User overwhelm)
3. **Should users customize Visual Bible?** (Director's Cut mode)
4. **Cache expiration?** (24h vs 7 days)

---

**Document Version:** 1.0  
**Last Updated:** 2026-03-03  
**Status:** Ready for Implementation
