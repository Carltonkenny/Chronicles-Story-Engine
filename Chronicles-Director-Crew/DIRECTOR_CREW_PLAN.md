# 🎬 Chronicles Director Crew Architecture

**Version:** 3.0 (Refined Option C)  
**Last Updated:** March 3, 2026  
**Status:** Production-Ready Design

---

## 📋 Executive Summary

The **Director Crew** is a multi-agent system that generates cinematic, emotionally-connected visual content for Chronicles stories. This is **Refined Option C** - strong prompts, signature items for character recognition, and minimal regeneration (<10%).

### Key Innovations

| Feature | Current System | Director Crew (Refined C) |
|---------|---------------|--------------------------|
| **LLM Calls** | 4 | 6-7 (optimized) |
| **Visuals** | 4 images | 11-15 visuals (images + videos) |
| **Character Consistency** | Medium | High (Signature Items + Bible) |
| **Signature Items** | No | Yes (1-2 per character) |
| **Emotional Arc** | No | Yes (mapped to story beats) |
| **Videos** | 0 | 2 (setting + story action) |
| **Regen Rate** | N/A | <10% (major failures only) |
| **DB Context** | Generic | Connected to story |
| **Latency** | 25-30s | 100-120s |
| **Cost** | $0.10 | $0.85-0.95 |
| **Price Point** | $0.25 | $0.75-1.25 |

---

## 🎯 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER REQUEST                                │
│  seed_idea + culture + timeline + theme                             │
└─────────────────────────────────────────────────────────────────────┘
    │
    │ T=0s
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│  AGENT 1: PLANNER (LLM #1)                                          │
│  • Input: User request + wiki_context (DB: culture+timeline+theme)  │
│  • Output: planner_hash, title, characters, plot outline            │
│  • Latency: 10-15s │ Cost: $0.02 │ DB: 3 queries                   │
└─────────────────────────────────────────────────────────────────────┘
    │
    │ T=15s
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│  AGENT 2: WRITER (LLM #2)                                           │
│  • Input: planner_hash + blueprint + wiki_context                   │
│  • Output: writer_hash, full_story_text (500-800 words)             │
│  • Latency: 10-15s │ Cost: $0.03 │ DB: 0 (reuses Planner's)        │
└─────────────────────────────────────────────────────────────────────┘
    │
    │ T=30s
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│  AGENT 3: DIRECTOR (LLM #3)                                         │
│  • Input: writer_hash + story_text + culture + timeline + theme     │
│  • Process:                                                         │
│    1. Fetch DB (culture + timeline + theme) - 3 queries             │
│    2. Create Connected Context                                      │
│    3. Map emotional arc to story beats                              │
│    4. Create Character Bibles (with Signature Items)                │
│    5. Create Shot Variation Matrix                                  │
│    6. Create Scene Briefs + Video Briefs                            │
│  • Output: Visual Bible (5-10KB JSON with ALL context)              │
│  • Latency: 15-20s │ Cost: $0.03 │ DB: 3 queries                   │
└─────────────────────────────────────────────────────────────────────┘
    │
    │ T=50s (Visual Bible broadcast)
    │
    ├──────────────────────┬──────────────────────┬─────────────────┐
    │                      │                      │                 │
    │ (PARALLEL EXECUTION) │                      │                 │
    │                      │                      │                 │
    ▼                      ▼                      ▼                 │
┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│ AGENT 4:     │  │ AGENT 5:     │  │ AGENT 6:     │               │
│ CINEMATO-    │  │ CHARACTER    │  │ VIDEO        │               │
│ GRAPHER      │  │ CREW         │  │ AGENT        │               │
│ (LLM #4)     │  │ (LLM #5)     │  │ (LLM #6)     │               │
│              │  │              │  │              │               │
│ Camera specs │  │ 3-5 portraits│  │ 2 video      │               │
│ per scene    │  │ per character│  │ prompts      │               │
│ ENHANCES:    │  │ ENHANCES:    │  │ ENHANCES:    │               │
│ - Lens choice│  │ - Pose       │  │ - Camera     │               │
│ - Background │  │ - Background │  │   movement   │               │
│ - Shadows    │  │ - Lighting   │  │ - Transition │               │
│              │  │   nuances    │  │   timing     │               │
│ LLM: 1       │  │ LLM: 1       │  │ LLM: 1       │               │
│ DB: 0        │  │ DB: 0        │  │ DB: 0        │               │
│ Latency: 10s │  │ Latency: 10s │  │ Latency: 10s │               │
│ Cost: $0.02  │  │ Cost: $0.03  │  │ Cost: $0.02  │               │
└──────────────┘  └──────────────┘  └──────────────┘               │
    │                      │                      │                 │
    └──────────────────────┴──────────────────────┘                 │
                           │                                        │
                           │ T=65s (All prompts ready)              │
                           ▼                                        │
┌────────────────────────────────────────────────────────────────────┐
│  IMAGE/VIDEO API GENERATION (PARALLEL)                             │
│  • Scene Images: 3 × $0.02 = $0.06 (15s)                          │
│  • Character Images: 6-10 × $0.02 = $0.12-0.20 (20s)              │
│  • Video 1 (Setting): 1 × $0.20 = $0.20 (30s)                     │
│  • Video 2 (Story): 1 × $0.20 = $0.20 (30s)                       │
│  Total API Time: 30s (parallel) │ Total API Cost: $0.58-0.66      │
└────────────────────────────────────────────────────────────────────┘
    │
    │ T=95s (All visuals generated)
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  AGENT 7: CONSISTENCY CHECKER (LLM #7)                             │
│  • Input: All generated images + videos + Visual Bible             │
│  • Process:                                                        │
│    ✅ PASS: Core appearance, signature items, colors, emotion      │
│    ⚠️ WARN: Background could be richer, lighting nuances           │
│    ❌ REJECT: Eyes wrong, signature item missing, colors wrong     │
│  • Regen Rate: <10% (major failures only)                          │
│  • Latency: 5s (+10s if regen needed) │ Cost: $0.02               │
└────────────────────────────────────────────────────────────────────┘
    │
    │ T=100-110s (Final validated output)
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  FINAL OUTPUT                                                      │
│  • 3 scene images (with characters)                                │
│  • 6-10 character portraits (emotional arc + signature items)      │
│  • 2 videos (15s each: setting + story action)                     │
│  • Connected DB context (for user display)                         │
│  • Validation report (quality assurance)                           │
│  TOTAL: 11-15 visuals                                              │
└────────────────────────────────────────────────────────────────────┘
```

---

## 📊 Metrics Summary

### Latency Breakdown

| Phase | Agents | Time | Cumulative |
|-------|--------|------|------------|
| **Phase 1** | Planner | 10-15s | 10-15s |
| **Phase 2** | Writer | 10-15s | 25-30s |
| **Phase 3** | Director | 15-20s | 45-50s |
| **Phase 4** | Cinematographer + Character Crew + Video Agent | 15s (parallel) | 60-65s |
| **Phase 5** | Image API + Video API | 30s (parallel) | 90-95s |
| **Phase 6** | Consistency Checker | 5s (+10s regen) | 95-110s |

**TOTAL: 95-110 seconds (1m 35s - 1m 50s)**

---

### API Calls Breakdown

| Component | Count | Cost |
|-----------|-------|------|
| **LLM Calls** | | |
| Planner | 1 | $0.02 |
| Writer | 1 | $0.03 |
| Director | 1 | $0.03 |
| Cinematographer | 1 | $0.02 |
| Character Crew | 1 | $0.03 |
| Video Agent | 1 | $0.02 |
| Consistency Checker | 1 | $0.02 |
| **LLM Subtotal** | **7** | **$0.17** |
| | | |
| **Image API** | | |
| Scene Images | 3 | $0.06 |
| Character Images | 6-10 | $0.12-0.20 |
| **Image Subtotal** | **9-13** | **$0.18-0.26** |
| | | |
| **Video API** | | |
| Video 1 (Setting) | 1 | $0.20 |
| Video 2 (Story) | 1 | $0.20 |
| **Video Subtotal** | **2** | **$0.40** |
| | | |
| **DB Queries** | | |
| Planner (culture+timeline+theme) | 3 | $0.00 |
| Director (culture+timeline+theme) | 3 | $0.00 |
| **DB Subtotal** | **6** | **$0.00** |
| | | |
| **GRAND TOTAL** | **25-29** | **$0.75-0.83** |

---

### Pricing Tiers

| Tier | Price | Includes | Cost | Margin | Latency |
|------|-------|----------|------|--------|---------|
| **Standard** | $0.25 | Story + 4 images (current) | $0.10 | 60% | 25-30s |
| **Director's Cut** | $0.75 | Story + 11-15 visuals (no videos) | $0.37-0.45 | 40-50% | 85-95s |
| **Premium** | $1.25 | Story + 11-15 visuals + 2 videos | $0.75-0.83 | 34-40% | 95-110s |
| **Ultimate** | $2.00 | Premium + retry + priority | $0.83-0.93 | 54-58% | 90-100s |

---

## 🎭 Agent Specifications

---

### AGENT 1: PLANNER

**File:** `chain.py` (existing)

**Purpose:** Story blueprint (title, characters, plot outline)

**Input:**
- User request (seed_idea, culture, timeline, theme)
- wiki_context (DB: culture + timeline + theme)

**Output:**
- planner_hash
- title
- characters (list)
- plot_outline

**LLM Calls:** 1

**DB Queries:** 3 (culture + timeline + theme)

**Latency:** 10-15s

**Cost:** $0.02

#### ✅ DO's:
- ✅ Use culture-specific names (NOT generic "John" or "Mary")
- ✅ Include specific sensory details (smells, sounds, textures)
- ✅ Avoid ALL traps listed in DB context
- ✅ Implement redirects from database context
- ✅ Synthesize culture + timeline + theme

#### ❌ DON'Ts:
- ❌ Use modern names or phrasing
- ❌ Generate generic "medieval" settings
- ❌ Ignore stereotype traps
- ❌ Create characters without cultural grounding

#### Pros:
- ✅ Sets story foundation
- ✅ DB context ensures cultural accuracy
- ✅ Fast (10-15s)

#### Cons:
- ❌ Limited creativity (must follow DB context)
- ❌ Names must be culturally accurate (harder for LLM)

#### Optimization (If Required):
```python
# Cache planner output per seed_idea hash
# If same seed_idea + culture + timeline + theme, return cached
if cache_key in _story_cache:
    return _story_cache[cache_key]
# Saves 10-15s on duplicate requests
```

---

### AGENT 2: WRITER

**File:** `chain.py` (existing)

**Purpose:** Full narrative (500-800 words)

**Input:**
- planner_hash
- blueprint (from Planner)
- wiki_context (same as Planner)

**Output:**
- writer_hash
- full_story_text
- setting
- characters (detailed)
- theme_reflection

**LLM Calls:** 1

**DB Queries:** 0 (reuses Planner's context)

**Latency:** 10-15s

**Cost:** $0.03

#### ✅ DO's:
- ✅ Open mid-action (never start with backstory)
- ✅ Show emotion through physical action (clenched fists, averted eyes)
- ✅ Weave backstory into action (don't dump)
- ✅ Use sensory language throughout
- ✅ Let the situation carry weight (don't editorialize)
- ✅ Use specific details from context

#### ❌ DON'Ts:
- ❌ Start with exposition/backstory
- ❌ Use internal monologue explaining feelings
- ❌ Use modern phrasing ("Okay", "Sure", "Like" as filler)
- ❌ Write less than 500 or more than 1000 words
- ❌ Ignore cultural context from DB

#### Pros:
- ✅ Creates the actual story
- ✅ Reuses Planner's DB context (no extra queries)
- ✅ Fast (10-15s)

#### Cons:
- ❌ Word count must be enforced (500-800)
- ❌ Must balance action with exposition

#### Optimization (If Required):
```python
# Word count validation BEFORE returning
if word_count < 500 or word_count > 1000:
    logger.warning(f"Word count out of range: {word_count}")
    # Trigger regeneration with word_count constraint
# Ensures quality before passing to Director
```

---

### AGENT 3: DIRECTOR

**File:** `director/agent.py` (NEW)

**Purpose:** DB context + Visual Bible creation + Signature Items

**Input:**
- writer_hash
- story_text
- culture
- timeline
- theme

**Process:**
1. Fetch DB (culture + timeline + theme) - 3 queries
2. Create Connected Context
3. Map emotional arc to story beats
4. Create Character Bibles (with Signature Items)
5. Create Shot Variation Matrix
6. Create Scene Briefs + Video Briefs

**Output:**
- Visual Bible (5-10KB JSON with ALL context)

**LLM Calls:** 1

**DB Queries:** 3

**Latency:** 15-20s

**Cost:** $0.03

#### ✅ DO's:
- ✅ Connect DB context to SPECIFIC story elements
- ✅ Create 1-2 Signature Items per character (MUST be unique)
- ✅ Map emotional arc to story beats
- ✅ Specify color palette from DB
- ✅ Define lighting style per emotional beat
- ✅ Create 4-5 shots per character with VARIATION
- ✅ Specify when signature items are visible per shot

#### ❌ DON'Ts:
- ❌ Create generic visual rules (must be story-specific)
- ❌ Forget signature items (MANDATORY for recognition)
- ❌ Use colors outside DB palette
- ❌ Create shots without variation (each must be unique)
- ❌ Make Visual Bible too long (>10KB)

#### Pros:
- ✅ Single source of truth for all crews
- ✅ Signature items ensure character recognition
- ✅ Connected context (not generic)
- ✅ Shot variation ensures visual interest

#### Cons:
- ❌ Prompt is VERY long (needs careful construction)
- ❌ DB queries add latency (15-20s)
- ❌ If Visual Bible is wrong, ALL crews fail

#### Optimization (If Required):
```python
# Cache Visual Bible per story_hash
# Same story = same Visual Bible (no regen needed)
if story_hash in visual_bible_cache:
    return visual_bible_cache[story_hash]
# Saves 15-20s on retry/regen
```

---

### AGENT 4: CINEMATOGRAPHER

**File:** `director/crews/cinematographer.py` (NEW)

**Purpose:** Camera specs for each scene

**Input:**
- Scene descriptions (from Director's Visual Bible)
- Connected DB Context
- Emotional Arc Map

**Output:**
- Camera specs per scene (2-3 shots each)

**LLM Calls:** 1

**DB Queries:** 0

**Latency:** 10s

**Cost:** $0.02

#### ✅ DO's:
- ✅ Match camera angle to emotion (low=power, high=weakness, dutch=tension)
- ✅ Match lighting to emotional arc (warm→mixed→cold)
- ✅ Use focal length appropriately (35mm=wide, 50mm=normal, 85mm=portrait)
- ✅ Specify depth of field (shallow=isolation, deep=context)
- ✅ Enhance Director's brief with specific lens/shadow details

#### ❌ DON'Ts:
- ❌ Use random angles (must match emotion)
- ❌ Use colors outside Director's palette
- ❌ Ignore emotional arc when specifying lighting
- ❌ Make all shots look the same (variety is key)

#### Pros:
- ✅ Adds cinematic quality
- ✅ Creative freedom WITHIN Director's framework
- ✅ Fast (10s)

#### Cons:
- ❌ Must balance creativity with consistency
- ❌ Camera specs must be technically accurate

#### Optimization (If Required):
```python
# Pre-define camera angle → emotion mapping
CAMERA_ANGLE_MAP = {
    "power": "low angle",
    "weakness": "high angle",
    "tension": "dutch angle",
    "intimacy": "straight-on close-up"
}
# Reduces LLM guesswork, ensures consistency
```

---

### AGENT 5: CHARACTER CREW

**File:** `director/crews/character_crew.py` (NEW)

**Purpose:** 3-5 character portraits per character (emotional arc)

**Input:**
- Character Bibles (from Director)
- Shot Variation Matrix (from Director)
- Connected DB Context
- Camera Specs (from Cinematographer)

**Output:**
- 3-5 image prompts per character

**LLM Calls:** 1

**DB Queries:** 0

**Latency:** 10s

**Cost:** $0.03

#### ✅ DO's:
- ✅ Core appearance MUST match Bible EXACTLY (eyes, hair, build, scars)
- ✅ Signature items MUST appear when specified
- ✅ Colors MUST be from Director's palette
- ✅ Emotion MUST match story beat
- ✅ ENHANCE Director's brief with specific details (pose, background, lighting nuances)
- ✅ Each shot MUST be visually unique (different angle/lighting/pose)

#### ❌ DON'Ts:
- ❌ Change core appearance (eyes, hair, build, scars)
- ❌ Omit signature items (when should be visible)
- ❌ Use colors outside palette
- ❌ Make all shots look the same
- ❌ Contradict Director's vision (enhance, don't change)

#### Pros:
- ✅ Character recognition via signature items
- ✅ Emotional arc through images
- ✅ Creative enhancement allowed
- ✅ Fast (10s)

#### Cons:
- ❌ Must balance consistency with variety
- ❌ Signature items must be visible (not hidden)
- ❌ 3-5 shots per character = many prompts to validate

#### Optimization (If Required):
```python
# Pre-validate signature items BEFORE generating prompts
for shot in shot_matrix:
    required_items = shot["signature_items_visible"]
    # Ensure each item is in prompt
    assert item in prompt for item in required_items
# Catches missing items before API call
```

---

### AGENT 6: VIDEO AGENT

**File:** `director/crews/video_agent.py` (NEW)

**Purpose:** Generate 2 video prompts (setting + story action)

**Input:**
- All previous outputs (Visual Bible)
- Connected DB Context

**Output:**
- 2 video prompts (15s each)

**LLM Calls:** 1

**DB Queries:** 0

**Latency:** 10s

**Cost:** $0.02

#### ✅ DO's:
- ✅ Video 1: NO characters (setting/city montage only)
- ✅ Video 2: MUST include characters (story action)
- ✅ Match DB color palette
- ✅ Match emotional arc (lighting progression)
- ✅ Specify camera movement (slow pan, push-in, etc.)
- ✅ Enhance Director's brief with specific transition timing

#### ❌ DON'Ts:
- ❌ Put characters in Video 1 (setting only)
- ❌ Omit characters from Video 2 (story action)
- ❌ Use colors outside palette
- ❌ Ignore emotional arc
- ❌ Make videos too long (>15s each)

#### Pros:
- ✅ Establishes mood (Video 1)
- ✅ Shows story climax (Video 2)
- ✅ Differentiates from competitors (no other story engine has video)
- ✅ Fast (10s)

#### Cons:
- ❌ Video API is expensive ($0.40 total)
- ❌ Video generation is slow (30s each)
- ❌ Must match image style (consistency challenge)

#### Optimization (If Required):
```python
# Make videos optional (Premium tier only)
if tier == "standard":
    skip_video_agent()
# Saves $0.40 and 30s for Standard tier
```

---

### AGENT 7: CONSISTENCY CHECKER

**File:** `director/consistency_checker.py` (NEW)

**Purpose:** Validate all outputs

**Input:**
- All generated images + videos
- Visual Bible

**Output:**
- Validation report (approved/rejected/warned)

**LLM Calls:** 1

**DB Queries:** 0

**Latency:** 5s (+10s if regen needed)

**Cost:** $0.02

#### ✅ DO's:
- ✅ PASS if core appearance matches (eyes, hair, build, scars)
- ✅ PASS if signature items present (when specified)
- ✅ PASS if colors from palette
- ✅ PASS if emotion matches story beat
- ✅ WARN for minor issues (background could be richer)
- ✅ REJECT only for major failures (eyes wrong, signature item missing)
- ✅ Keep regen rate <10%

#### ❌ DON'Ts:
- ❌ Reject for creative enhancements (if they don't contradict)
- ❌ Reject for minor issues (warn instead)
- ❌ Let >10% fail (means Director's prompts are weak)
- ❌ Let 0% fail (means you're too lenient)
- ❌ Regenerate for minor issues (only major failures)

#### Pros:
- ✅ Catches consistency errors
- ✅ Signature items enforced
- ✅ Minimal regen (<10%)
- ✅ Fast (5s)

#### Cons:
- ❌ Must balance strictness with flexibility
- ❌ Regen adds latency (+10s) and cost (+$0.02-0.06)
- ❌ Must validate 11-15 visuals quickly

#### Optimization (If Required):
```python
# Pre-check signature items with CV (Computer Vision)
# Before LLM validation, use CV to detect:
# - Eyes (color match)
# - Hair (style match)
# - Signature items (present/absent)
# Faster than LLM, catches obvious failures
```

---

## 🗄️ Database Schema

### Existing Tables (No Changes Needed)

```sql
-- Cultures table (already exists)
CREATE TABLE cultures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  fallback_text TEXT,
  traps TEXT,  -- JSON array
  redirects TEXT,  -- JSON array
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Timelines table (already exists)
CREATE TABLE timelines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  fallback_text TEXT,
  era_dates TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Themes table (already exists)
CREATE TABLE themes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  craft_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📁 File Structure

```
Chronicles-Engine/
└── backend/
    ├── chain.py                    # Planner + Writer (existing)
    ├── tools.py                    # DB context (existing)
    ├── image_agent.py              # Current image agent (existing)
    │
    └── director/                   # NEW Director Crew module
        ├── __init__.py
        ├── agent.py                # Director agent
        ├── visual_bible.py         # Visual Bible schema
        ├── consistency_checker.py  # Consistency Checker agent
        │
        ├── crews/
        │   ├── __init__.py
        │   ├── cinematographer.py  # Cinematographer agent
        │   ├── character_crew.py   # Character Crew agent
        │   └── video_agent.py      # Video Agent agent
        │
        └── prompts/
            ├── __init__.py
            ├── director_prompt.py
            ├── cinematographer_prompt.py
            ├── character_crew_prompt.py
            └── video_agent_prompt.py
```

---

## 🚀 Implementation Phases

### Phase 1: Director Core (Week 1-2)

- [ ] Create `director/` directory structure
- [ ] Implement `visual_bible.py` schema
- [ ] Implement `agent.py` (Director)
- [ ] Add DB connection methods
- [ ] Test Director with sample story

**Deliverable:** Director creates Visual Bible with Signature Items

---

### Phase 2: Crew Agents (Week 3-4)

- [ ] Implement `cinematographer.py`
- [ ] Implement `character_crew.py`
- [ ] Implement `video_agent.py`
- [ ] Test each crew independently

**Deliverable:** All 3 crew agents working

---

### Phase 3: Consistency & Integration (Week 5-6)

- [ ] Implement `consistency_checker.py`
- [ ] Integrate with `main.py`
- [ ] Add `/generate-story-premium` endpoint
- [ ] Add caching (Visual Bible per story_hash)
- [ ] Load testing

**Deliverable:** Premium endpoint working

---

### Phase 4: Polish & Optimization (Week 7-8)

- [ ] Optimize prompts for cost/latency
- [ ] Add retry logic for failed generations (regen <10%)
- [ ] Add quality scoring
- [ ] Add tiered pricing (Standard/Director's Cut/Premium)
- [ ] Documentation

**Deliverable:** Production-ready system

---

## 📊 Metrics to Track

| Metric | Target | Why |
|--------|--------|-----|
| Visual Bible size | <10KB | Keep broadcast efficient |
| Crew parallelism | 3+ concurrent | Minimize latency |
| Consistency pass rate | >90% | Quality control |
| Regen rate | <10% | Prompts strong enough |
| Signature item detection | >95% | Character recognition |
| DB query time | <5s total | Director bottleneck |
| Total latency | <120s | User experience |
| Cost per story | <$1.00 | Profitability |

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

# Signature Item Configuration
SIGNATURE_ITEM_ENFORCEMENT=strict  # strict, lenient
SIGNATURE_ITEM_REGEN=true  # Regen if missing
SIGNATURE_ITEM_MIN_COUNT=1  # Min 1 per character
SIGNATURE_ITEM_MAX_COUNT=2  # Max 2 per character

# Image/Video API Configuration
IMAGE_API_BASE_URL=https://gen.pollinations.ai/image
VIDEO_API_BASE_URL=https://api.runwayml.com/v1
IMAGE_API_TIMEOUT=30
VIDEO_API_TIMEOUT=45

# Consistency Checker Configuration
CONSISTENCY_REGEN_THRESHOLD=0.10  # 10% max regen rate
CONSISTENCY_WARN_THRESHOLD=0.30  # 30% warn rate
CONSISTENCY_STRICTNESS=balanced  # strict, balanced, lenient

# Database Configuration
DB_CONNECTION_POOL_SIZE=10
DB_QUERY_TIMEOUT=5
```

---

## ✅ Consistency Checklist

| Agent | Consistency Mechanism | Enforced By |
|-------|----------------------|-------------|
| **Director** | Creates Visual Bible + Signature Items | DB queries + prompt framing |
| **Cinematographer** | Lighting matches theme arc | Emotional arc map |
| **Character Crew** | Core appearance + Signature Items locked | Character Bible + validation |
| **Video Agent** | Colors from DB palette | Prompt template |
| **Consistency Checker** | Validates all outputs | LLM + schema validation |

---

## 🎯 Signature Items Deep Dive

### Why Signature Items Matter

| Problem | Solution |
|---------|----------|
| ❌ "All Vikings look the same" | ✅ Ragnar has SCAR + FAMILY SWORD |
| ❌ "Can't tell characters apart" | ✅ Astrid has SILVER ARM RING |
| ❌ "Characters feel generic" | ✅ Each has 1-2 UNIQUE identifiers |

### Signature Item Rules

| Rule | Why | Example |
|------|-----|---------|
| **1-2 items per character** | More = cluttered | Ragnar: Scar + Family sword |
| **Must appear in EVERY shot** | Recognition | Astrid's arm ring in ALL 5 shots |
| **Must be UNIQUE to character** | No overlap | Only Ragnar has the scar |
| **Must be STORY-RELEVANT** | Not random | Arm ring = honor (betrayed) |
| **Must be VISUALLY CLEAR** | Recognizable at small size | Scar is bold, not subtle |

### Signature Item Examples

```json
{
  "Ragnar Frostskjold": {
    "signature_items": [
      {
        "name": "Family Crest Sword",
        "description": "Iron sword with wolf-head pommel",
        "when_visible": "shots 1, 3, 4, 5 (NOT shot 2 - close-up face)",
        "significance": "Passed down 5 generations - represents honor"
      },
      {
        "name": "Jagged Scar",
        "description": "Pink scar from left temple to cheekbone",
        "when_visible": "ALL shots (facial feature)",
        "significance": "From first battle - proves warrior status"
      }
    ]
  },
  "Astrid Ironhand": {
    "signature_items": [
      {
        "name": "Silver Arm Ring",
        "description": "Twisted silver band on RIGHT forearm",
        "when_visible": "ALL shots (arm always visible)",
        "significance": "Family honor - removing it = ultimate shame"
      }
    ]
  }
}
```

---

## 🎯 Final Notes

### Why This Architecture Works

1. **Director as Single Source of Truth** - All context flows from Director, ensuring consistency
2. **Signature Items** - Character recognition across all shots
3. **Shot Variation Matrix** - Each shot is visually unique (different angle/lighting/pose)
4. **Connected DB Context** - DB context tied to YOUR story, not generic facts
5. **Minimal Regen (<10%)** - Strong prompts + Consistency Checker catches only major failures
6. **Creative Enhancement** - Crews enhance Director's vision (not slaves to it)

### Trade-offs

| Aspect | Benefit | Cost |
|--------|---------|------|
| 7 LLM calls | High quality, consistency | $0.17 LLM cost |
| 95-110s latency | Cinematic output | User wait time |
| 11-15 visuals | Rich storytelling | $0.58-0.66 API cost |
| Signature items | Character recognition | +1-2 items to track |
| Consistency Checker | 90%+ consistency | +5s, +$0.02 |

### When to Use

| Use Case | Recommended Tier |
|----------|-----------------|
| Quick story generation | Standard ($0.25) |
| Rich visual storytelling | Director's Cut ($0.75) |
| Premium cinematic experience | Premium ($1.25) |
| Professional/commercial use | Ultimate ($2.00) |

---

## 📈 Optimization Opportunities (Only If Required)

### Optimization 1: Cache Visual Bible

```python
# Cache Visual Bible per story_hash
if story_hash in visual_bible_cache:
    return visual_bible_cache[story_hash]
# Saves 15-20s on retry/regen
```

**Impact:** -15-20s on regen, -$0.03 on regen

---

### Optimization 2: Pre-Validate Signature Items with CV

```python
# Before LLM validation, use Computer Vision to detect:
# - Eyes (color match)
# - Hair (style match)
# - Signature items (present/absent)
# Faster than LLM, catches obvious failures
```

**Impact:** -3s on Consistency Checker, catches 50% of failures before LLM

---

### Optimization 3: Make Videos Optional (Tier-Based)

```python
# Skip Video Agent for Standard/Director's Cut tiers
if tier in ["standard", "directors_cut"]:
    skip_video_agent()
# Saves $0.40 and 30s
```

**Impact:** -$0.40, -30s for lower tiers

---

### Optimization 4: Parallel Crew Execution

```python
# Run all 3 crews FULLY parallel (not sequential)
cinematographer, character_crew, video_agent = await asyncio.gather(
    cinematographer.generate(),
    character_crew.generate(),
    video_agent.generate()
)
# Saves 10-15s
```

**Impact:** -10-15s total latency

---

**Document Version:** 3.0 (Refined Option C)  
**Last Updated:** March 3, 2026  
**Status:** Production-Ready Design ✅
