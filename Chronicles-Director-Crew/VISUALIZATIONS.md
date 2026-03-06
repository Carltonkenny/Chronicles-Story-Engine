# 🎨 Director Crew Visualizations

Multiple ways to visualize the Director Crew architecture.

---

## 1️⃣ ORGANIZATIONAL CHART (Corporate Hierarchy)

```
┌─────────────────────────────────────────────────────────────────┐
│                        VISUAL DIRECTOR                          │
│  "I read the story, researched the era, and created the style"  │
│                                                                 │
│  Input:  planner_hash, writer_hash, culture, timeline, theme    │
│  Output: Visual Bible (5-10KB JSON with ALL context)            │
│  DB:     ✅ Fetches culture + timeline + theme (3 queries)      │
│  LLM:    1 call                                                 │
│  Time:   15-20s                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Visual Bible (broadcast)
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│  SCENE LEAD   │   │ CHARACTER     │   │  THEME LEAD   │
│               │   │ LEAD          │   │               │
│ • 3 city vids │   │ • 3 chars     │   │ • 1 mood vid  │
│ • 2 scene img │   │ • 2-4 imgs    │   │ • 3 symbols   │
│ • angles      │   │ • full body   │   │ • reflection  │
│               │   │ • close-ups   │   │               │
│ LLM: 1-2      │   │ LLM: 2-3      │   │ LLM: 1        │
│ 15-20s        │   │ 20-30s        │   │ 10-15s        │
│ NO DB         │   │ NO DB         │   │ NO DB         │
└───────────────┘   └───────────────┘   └───────────────┘
        │                     │                     │
        └─────────────────────┴─────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │ CONSISTENCY     │
                    │ CHECKER         │
                    │ • Validates all │
                    │ • Pass/Fail     │
                    │ LLM: 1          │
                    │ 5-10s           │
                    │ NO DB           │
                    └─────────────────┘
```

---

## 2️⃣ FLOWCHART (Process Flow)

```
┌─────────────┐
│   USER      │
│   REQUEST   │
│  (culture,  │
│   timeline, │
│   theme,    │
│   seed)     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  PLANNER    │ ──┐
│  (LLM #1)   │   │  DB
│  blueprint  │   │ Pure creativity
└──────┬──────┘ ──┘
       │ planner_hash
       ▼
┌─────────────┐
│   WRITER    │ ──┐
│  (LLM #2)   │   │  DB
│  narrative  │   │ Uses blueprint
└──────┬──────┘ ──┘
       │ writer_hash
       ▼
┌─────────────────────────────────────────┐
│           DIRECTOR                      │
│  (LLM #3)                               │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ 1. Receive planner_hash           │  │
│  │ 2. Receive writer_hash            │  │
│  │ 3. FETCH DB: culture              │  │
│  │ 4. FETCH DB: timeline             │  │
│  │ 5. FETCH DB: theme                │  │
│  │ 6. Create Visual Bible (JSON)     │  │
│  │ 7. Broadcast to all crews         │  │
│  └───────────────────────────────────┘  │
└──────────────┬──────────────────────────┘
               │
               │ Visual Bible
               │ (ALL context embedded)
               │
         ┌─────┴─────┬─────────────┐
         │           │             │
         ▼           ▼             ▼
    ┌─────────┐ ┌──────────┐ ┌──────────┐
    │ SCENE   │ │CHARACTER │ │  THEME   │
    │ CREW    │ │ CREW     │ │  CREW    │
    │(LLM #4) │ │(LLM #5-6)│ │(LLM #7)  │
    │         │ │          │ │          │
    │ Parallel│ │ Parallel │ │ Parallel │
    │ Execution││ Execution│ │ Execution│
    │ NO DB   │ │ NO DB    │ │ NO DB    │
    └────┬────┘ └────┬─────┘ └────┬─────┘
         │          │             │
         └──────────┴─────────────┘
                    │
                    ▼
           ┌─────────────────┐
           │  CONSISTENCY    │ (LLM #8)
           │  CHECKER        │ NO DB
           └────────┬────────┘
                    │
                    ▼
           ┌─────────────────┐
           │  FINAL OUTPUT   │
           │  15-20 images   │
           │  4-5 videos     │
           │  100% consistent│
           └─────────────────┘
```

---

## 3️⃣ NETWORK GRAPH (Agent Communication)

```
                    ┌─────────────┐
                    │   DATABASE  │
                    │  (context)  │
                    └──────┬──────┘
                           │
                           │ fetch() x3
                           │ (Director ONLY)
                           │
┌─────────────┐      ┌─────▼──────┐      ┌─────────────┐
│  PLANNER    │─────►│  DIRECTOR  │◄─────│   WRITER    │
│  (hash)     │      │  (brain)   │      │  (hash)     │
│  NO DB      │      │  SOLE DB   │      │  NO DB      │
└─────────────┘      └─────┬──────┘      └─────────────┘
                           │
                           │ broadcast(Visual Bible)
                           │ (ALL context embedded)
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
         │                 │                 │
    ┌────▼────┐      ┌─────▼──────┐   ┌─────▼──────┐
    │ SCENE   │      │ CHARACTER  │   │  THEME     │
    │ Agent   │      │ Agent      │   │  Agent     │
    │ NO DB   │      │ NO DB      │   │  NO DB     │
    └────┬────┘      └─────┬──────┘   └─────┬──────┘
         │                 │                 │
         │                 │                 │
         └─────────────────┼─────────────────┘
                           │
                           │ submit(outputs)
                           │
                    ┌──────▼──────┐
                    │ CONSISTENCY │
                    │   GATE      │
                    │  NO DB      │
                    └──────┬──────┘
                           │
                           │ approve/reject
                           │
                    ┌──────▼──────┐
                    │   OUTPUT    │
                    └─────────────┘
```

---

## 4️⃣ FILM PRODUCTION SET (Metaphor)

```
┌─────────────────────────────────────────────────────────────┐
│                    HOLLYWOOD MOVIE SET                      │
└─────────────────────────────────────────────────────────────┘

         DIRECTOR (Vision Holder) - SOLE RESEARCHER
         ┌──────────────────────────────────────────────┐
         │ "I read the script (story),                  │
         │  researched the era (DB fetch x3),           │
         │  and created the visual style guide          │
         │  (Visual Bible) for all departments"         │
         │                                              │
         │  ONLY department that does research          │
         └──────────────────────────────────────────────┘
                            │
                            │ Style Guide (Visual Bible)
                            │
    ┌───────────────────────┼───────────────────────┐
    │                       │                       │
    ▼                       ▼                       ▼
┌─────────┐          ┌──────────────┐        ┌──────────┐
│  CINEMA │          │  COSTUME &   │        │  MOOD &  │
│  DEPT   │          │  MAKEUP DEPT │        │  SYMBOL  │
│  (Scene)│          │ (Character)  │        │ (Theme)  │
│         │          │              │        │          │
│ • Sets  │          │ • Actors     │        │ • Music  │
│ • Lights│          │ • Wardrobe   │        │ • Colors │
│ • Angles│          │ • Props      │        │ • Vibes  │
│         │          │              │        │          │
│ NO DB   │          │ NO DB        │        │ NO DB    │
│ (has    │          │ (has         │        │ (has     │
│  guide) │          │  guide)      │        │  guide)  │
└─────────┘          └──────────────┘        └──────────┘
    │                       │                       │
    └───────────────────────┴───────────────────────┘
                            │
                            │ All footage
                            │
                    ┌───────▼───────┐
                    │   EDITOR      │
                    │ (Consistency  │
                    │  Checker)     │
                    │ NO DB         │
                    └───────┬───────┘
                            │
                            │ Final cut
                            │
                    ┌───────▼───────┐
                    │   CINEMA      │
                    │   (Output)    │
                    └───────────────┘
```

---

## 5️⃣ DATA FLOW (JSON Pipeline)

```
INPUT:
{
  "seed_idea": "A merchant discovers betrayal...",
  "culture": "viking",
  "timeline": "high_medieval",
  "theme": "betrayal"
}

         │
         ▼ (LLM #1-2, NO DB)

PLANNER + WRITER OUTPUT:
{
  "planner_hash": "abc123",
  "writer_hash": "def456",
  "title": "The Merchant's Secret",
  "story": "Ragnar gripped the parchment...",
  "characters": ["Ragnar Frostskjold", "Astrid Ironhand"]
}

         │
         ▼ (LLM #3, FETCHES DB)

DIRECTOR OUTPUT (Visual Bible):
{
  "story_hash": "xyz789",
  "planner_hash": "abc123",
  "writer_hash": "def456",
  
  "culture_context": {
    "id": "viking",
    "fallback_text": "...",
    "traps": ["horned helmets"],
    "redirects": ["show trade networks"],
    "visual_elements": {
      "architecture": "curved oak timber beams",
      "materials": "oak, iron, wool",
      "colors": ["woad blue", "madder red"],
      "symbols": ["Thor's hammer", "ravens"],
      "lighting": "firelight, dramatic shadows",
      "clothing": "tunics, cloaks with brooches"
    }
  },
  
  "timeline_context": {
    "id": "high_medieval",
    "era_dates": "1000-1300 CE",
    "technology": "iron smelting, shipbuilding",
    "social_structure": "jarls, karls, thralls"
  },
  
  "theme_context": {
    "id": "betrayal",
    "craft_notes": "...",
    "visual_motifs": ["broken oath ring", "ravens watching"]
  },
  
  "visual_rules": {
    "color_palette": ["#4682B4", "#8B0000", "#708090"],
    "lighting_style": "chiaroscuro, firelight",
    "camera_style": "low angles, dutch angles",
    "character_consistency": {
      "Ragnar": {"eyes": "steel-gray", "hair": "salt-pepper braids"},
      "Astrid": {"eyes": "ice-blue", "hair": "raven black"}
    }
  },
  
  "scene_briefs": [...],
  "character_briefs": [...],
  "theme_brief": {...}
}

         │
         │ (broadcast - ALL context embedded)
         │

    ┌────┴────┬────────────┐
    ▼         ▼            ▼
 SCENE    CHARACTER    THEME
 CREW      CREW         CREW
 (NO DB)   (NO DB)      (NO DB)
 (LLM)     (LLM)        (LLM)

    │         │            │
    └────┬────┴────────────┘
         │
         ▼ (LLM #8, NO DB)

CONSISTENCY CHECK OUTPUT:
{
  "approved": true,
  "conflicts": [],
  "outputs": {
    "scenes": [...],
    "characters": [...],
    "theme": [...]
  }
}

         │
         ▼

FINAL OUTPUT:
{
  "15-20 images": [...],
  "4-5 videos": [...],
  "consistent": true,
  "visual_bible_hash": "..."
}
```

---

## 6️⃣ BRAIN NEURAL NETWORK (Cognitive)

```
                    ┌─────────────────┐
                    │  PREFRONTAL     │
                    │  CORTEX         │
                    │  (Director)     │
                    │                 │
                    │  • Planning     │
                    │  • Context      │
                    │  • Memory (DB)  │
                    │  SOLE FETCHER   │
                    └────────┬────────┘
                             │
                             │ Neural signals
                             │ (Visual Bible)
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  VISUAL CORTEX  │ │  MOTOR CORTEX   │ │  LIMBIC SYSTEM  │
│  (Scene Crew)   │ │ (Character Crew)│ │  (Theme Crew)   │
│                 │ │                 │ │                 │
│  • Spatial      │ │  • Appearance   │ │  • Emotion      │
│  • Lighting     │ │  • Movement     │ │  • Mood         │
│  • Angles       │ │  • Expression   │ │  • Symbols      │
│                 │ │                 │ │                 │
│  NO DB          │ │  NO DB          │ │  NO DB          │
│  (receives      │ │  (receives      │ │  (receives      │
│   context)      │ │   context)      │ │   context)      │
└────────┬────────┘ └────────┬────────┘ └────────┬────────┘
         │                   │                   │
         └───────────────────┴───────────────────┘
                             │
                             │ Integrated output
                             │
                    ┌─────────────────┐
                    │  CEREBELLUM     │
                    │  (Consistency)  │
                    │                 │
                    │  • Coordination │
                    │  • Balance      │
                    │  • Timing       │
                    └────────┬────────┘
                             │
                             │ Final action
                             │
                    ┌─────────────────┐
                    │  OUTPUT         │
                    │  (Behavior)     │
                    └─────────────────┘
```

---

## 7️⃣ TIMELINE DIAGRAM (Gantt Chart)

```
Time (seconds)    0        10        20        30        40        50        60        70        80
                  │─────────│─────────│─────────│─────────│─────────│─────────│─────────│─────────│
                  
Planner (LLM #1)  ██████████
                  │
Writer (LLM #2)              ██████████
                             │
Director (LLM #3)                        ████████████████
(DB fetch x3)                            │
                                         │
Visual Bible                             ▼
                                         │
Scene Crew (LLM #4)                                  ████████████
                                                     │
Character Crew (LLM #5-6)                            ██████████████████
                                                     │
Theme Crew (LLM #7)                                  ██████████
                                                     │
Consistency (LLM #8)                                                         ████████
                                                                             │
                                                                             ▼
FINAL OUTPUT                                                                 READY
```

**Total: ~60-70 seconds (with parallel crew execution)**

---

## 8️⃣ COMPARISON MATRIX (Current vs Director Crew)

```
┌─────────────────────┬──────────────────────┬──────────────────────────────┐
│     METRIC          │   CURRENT (4 LLM)    │   DIRECTOR CREW (8 LLM)      │
├─────────────────────┼──────────────────────┼──────────────────────────────┤
│ LLM Calls           │ 4                    │ 8                            │
│                     │                      │                              │
│ DB Queries          │ 3 (Planner)          │ 3 (Director ONLY)            │
│                     │                      │                              │
│ Latency             │ ~25s                 │ ~60s                         │
│                     │                      │                              │
│ Cost per Story      │ ~$0.10               │ ~$0.20                       │
│                     │                      │                              │
│ Images Generated    │ 4                    │ 15-20                        │
│                     │                      │                              │
│ Videos Generated    │ 0                    │ 4-5                          │
│                     │                      │                              │
│ Consistency         │ Medium               │ High (Visual Bible)          │
│                     │                      │                              │
│ Cultural Accuracy   │ Good                 │ Excellent (DB context)       │
│                     │                      │                              │
│ Use Case            │ Standard tier        │ Premium tier ($0.50)         │
└─────────────────────┴──────────────────────┴──────────────────────────────┘
```

---

## 9️⃣ AGENT RESPONSIBILITY MATRIX

```
┌──────────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
│   AGENT      │ PLANNER  │ WRITER   │ DIRECTOR │ CREWS    │ CONSIST. │
├──────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Fetches DB?  │   ❌ NO  │   ❌ NO  │   ✅ YES │   ❌ NO  │   ❌ NO  │
│              │          │          │          │          │          │
│ LLM Calls    │    1     │    1     │   1-2    │   4-6    │    1     │
│              │          │          │          │          │          │
│ Receives     │  User    │ Planner  │ Planner  │  Visual  │  All     │
│ Input From   │  Input   │  Output  │ + Writer │  Bible   │ Outputs  │
│              │          │          │          │          │          │
│ Output       │ Blueprint│ Narrative│  Visual  │ Images/  │ Pass/    │
│              │          │          │  Bible   │ Videos   │  Fail    │
│              │          │          │          │          │          │
│ DB Queries   │    0     │    0     │    3     │    0     │    0     │
│              │          │          │          │          │          │
│ Latency      │  10-15s  │  10-15s  │  15-20s  │  20-30s  │  5-10s   │
└──────────────┴──────────┴──────────┴──────────┴──────────┴──────────┘
```

---

**Choose the visualization that best helps your team understand the architecture!** 🎨
