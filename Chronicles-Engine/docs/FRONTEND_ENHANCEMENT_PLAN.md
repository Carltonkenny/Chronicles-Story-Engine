# Frontend Enhancement Plan

## Overview

Transform Chronicles Story Engine from a single-page generator into a full-featured web application with multiple pages, user accounts, and rich storytelling features.

---

## Architecture Decision

### Current State
- Single HTML file (`index.html`)
- Vanilla JavaScript
- No routing
- No persistent state

### Target State
- **Option A: Keep Vanilla** (Recommended for now)
  - Multiple HTML files with shared layout
  - JavaScript for dynamic behavior
  - LocalStorage for client-side state
  - Supabase JS client for auth/data
  
- **Option B: Upgrade to Framework** (Future)
  - React/Vue/Svelte
  - Component-based architecture
  - Client-side routing
  - State management

**Decision:** Start with Option A, migrate to Option B when complexity demands it.

---

## Page Structure

```
/ (index.html)
├── Home/Landing Page
│   ├── Hero section with tagline
│   ├── Featured stories showcase
│   ├── Culture explorer grid
│   └── Call-to-action: "Generate Your Story"
│
├── /generate.html
│   ├── Story generation form
│   ├── Real-time preview
│   ├── Audio player
│   └── Image display
│
├── /stories.html
│   ├── User's story history (requires auth)
│   ├── Search/filter
│   ├── Favorites section
│   └── Export/share options
│
├── /cultures/
│   ├── /index.html (culture list)
│   ├── /egyptian.html
│   ├── /viking.html
│   ├── /chola.html
│   └── ... (24 culture pages)
│
├── /timelines/
│   ├── /index.html (timeline list)
│   ├── /bronze-age.html
│   ├── /medieval.html
│   └── ... (14 timeline pages)
│
├── /themes/
│   ├── /index.html (theme list)
│   ├── /betrayal.html
│   ├── /deception.html
│   └── ... (20 theme pages)
│
├── /about.html
│   ├── Project information
│   ├── Technology stack
│   ├── Ethics statement
│   └── GitHub link
│
└── /auth.html (or modal)
    ├── Sign in form
    ├── Sign up form
    └── Password reset
```

---

## Shared Components

### 1. Navigation Bar

```html
<!-- Include in all pages via <script> or server-side include -->
<nav class="navbar">
  <div class="nav-brand">
    <a href="/">📜 Chronicles</a>
  </div>
  
  <div class="nav-links">
    <a href="/generate.html">Generate</a>
    <a href="/cultures/">Cultures</a>
    <a href="/timelines/">Timelines</a>
    <a href="/themes/">Themes</a>
    <a href="/stories.html" id="nav-stories" style="display:none">My Stories</a>
    <a href="/about.html">About</a>
  </div>
  
  <div class="nav-auth" id="auth-buttons">
    <button onclick="showSignIn()">Sign In</button>
    <button onclick="showSignUp()">Sign Up</button>
  </div>
  
  <div class="nav-user" id="user-menu" style="display:none">
    <span id="user-email"></span>
    <button onclick="signOut()">Sign Out</button>
  </div>
</nav>
```

### 2. Footer

```html
<footer class="footer">
  <div class="footer-content">
    <div class="footer-section">
      <h4>Chronicles Story Engine</h4>
      <p>Generate culturally-grounded historical stories with AI</p>
    </div>
    
    <div class="footer-section">
      <h4>Explore</h4>
      <ul>
        <li><a href="/cultures/">Cultures</a></li>
        <li><a href="/timelines/">Timelines</a></li>
        <li><a href="/themes/">Themes</a></li>
      </ul>
    </div>
    
    <div class="footer-section">
      <h4>Connect</h4>
      <ul>
        <li><a href="https://github.com/your-repo">GitHub</a></li>
        <li><a href="/about.html">About</a></li>
      </ul>
    </div>
  </div>
  
  <div class="footer-bottom">
    <p>&copy; 2026 Chronicles Story Engine. MIT License.</p>
  </div>
</footer>
```

### 3. Auth Modal

```html
<!-- auth-modal.html -->
<div id="auth-modal" class="modal" style="display:none">
  <div class="modal-content">
    <span class="close" onclick="closeAuthModal()">&times;</span>
    
    <div id="signin-form">
      <h2>Sign In</h2>
      <form onsubmit="handleSignIn(event)">
        <input type="email" id="signin-email" placeholder="Email" required>
        <input type="password" id="signin-password" placeholder="Password" required>
        <button type="submit">Sign In</button>
      </form>
      <p>Don't have an account? <a onclick="showSignUpForm()">Sign Up</a></p>
    </div>
    
    <div id="signup-form" style="display:none">
      <h2>Sign Up</h2>
      <form onsubmit="handleSignUp(event)">
        <input type="text" id="signup-name" placeholder="Full Name" required>
        <input type="email" id="signup-email" placeholder="Email" required>
        <input type="password" id="signup-password" placeholder="Password (min 8 chars)" required>
        <button type="submit">Sign Up</button>
      </form>
      <p>Already have an account? <a onclick="showSignInForm()">Sign In</a></p>
    </div>
  </div>
</div>
```

---

## Page-by-Page Specifications

### 1. Home Page (`index.html`)

**Purpose:** Landing page, showcase, entry point

**Sections:**

```html
<!-- Hero Section -->
<section class="hero">
  <h1>Chronicles Story Engine</h1>
  <p class="tagline">Generate culturally-grounded historical stories with AI</p>
  <p class="subtagline">24 cultures × 14 timelines × 20 themes = 6,720 unique stories</p>
  <button onclick="location.href='/generate.html'">Generate Your Story</button>
</section>

<!-- Featured Stories -->
<section class="featured-stories">
  <h2>Featured Stories</h2>
  <div class="story-grid" id="featured-stories-grid">
    <!-- Dynamically loaded from database -->
  </div>
</section>

<!-- Culture Explorer -->
<section class="culture-explorer">
  <h2>Explore Cultures</h2>
  <div class="culture-grid">
    <div class="culture-card" onclick="location.href='/cultures/egyptian.html'">
      <div class="culture-icon">🏺</div>
      <h3>Egyptian</h3>
      <p>Ancient Egypt (3,100–30 BCE)</p>
    </div>
    <div class="culture-card" onclick="location.href='/cultures/viking.html'">
      <div class="culture-icon">⚔️</div>
      <h3>Viking</h3>
      <p>Norse traders and settlers (793–1,100 CE)</p>
    </div>
    <!-- ... more cultures ... -->
  </div>
  <a href="/cultures/" class="view-all">View All 24 Cultures →</a>
</section>

<!-- How It Works -->
<section class="how-it-works">
  <h2>How It Works</h2>
  <div class="steps">
    <div class="step">
      <div class="step-number">1</div>
      <h3>Choose Your Setting</h3>
      <p>Select from 24 cultures across 14 historical periods</p>
    </div>
    <div class="step">
      <div class="step-number">2</div>
      <h3>Pick a Theme</h3>
      <p>From ambition to betrayal, discovery to sacrifice</p>
    </div>
    <div class="step">
      <div class="step-number">3</div>
      <h3>Provide a Seed</h3>
      <p>A character, situation, or conflict to build upon</p>
    </div>
    <div class="step">
      <div class="step-number">4</div>
      <h3>Get Your Story</h3>
      <p>350-800 words of culturally-authentic narrative</p>
    </div>
  </div>
</section>
```

---

### 2. Generate Page (`generate.html`)

**Purpose:** Main story generation interface

**Layout:**

```
┌─────────────────────────────────────────────┐
│  Generation Form (Left Panel)               │
│  ┌─────────────────────────────────────┐   │
│  │ Seed Idea (text input)              │   │
│  │ Culture (dropdown)                  │   │
│  │ Timeline (dropdown)                 │   │
│  │ Theme (dropdown)                    │   │
│  │ [Generate Story] button             │   │
│  └─────────────────────────────────────┘   │
├─────────────────────────────────────────────┤
│  Story Output (Right Panel)                 │
│  ┌─────────────────────────────────────┐   │
│  │ [Image Panel - NEW]                 │   │
│  │ ┌─────────────────────────────────┐ │   │
│  │ │  AI-generated scene image       │ │   │
│  │ │  or shimmer placeholder         │ │   │
│  │ └─────────────────────────────────┘ │   │
│  │ 🎨 AI-generated scene               │   │
│  ├─────────────────────────────────────┤   │
│  │ Title                               │   │
│  │ Setting                             │   │
│  │ Characters                          │   │
│  │ Story (scrollable)                  │   │
│  │ Theme Reflection                    │   │
│  ├─────────────────────────────────────┤   │
│  │ [▶ Play Audio] [⬇ Download]        │   │
│  │ [⭐ Favorite] [📤 Share]            │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

**New: Image Panel Integration**

```html
<!-- Add to story output section -->
<div id="story-image-panel" class="story-image-panel" style="display:none">
  <div class="image-placeholder" id="image-placeholder">
    <div class="shimmer"></div>
  </div>
  <img 
    id="story-image" 
    alt="AI-generated scene" 
    style="display:none"
    loading="lazy"
  />
  <div class="image-caption">
    🎨 AI-generated scene based on story setting
  </div>
</div>

<style>
.story-image-panel {
  width: 100%;
  aspect-ratio: 16/9;
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid #f0a500;
  margin: 1rem 0;
  position: relative;
  background: #1a1a2e;
}

.image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.shimmer {
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    #1a1a2e 0%,
    #2d2d44 50%,
    #1a1a2e 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.story-image-panel img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: fadeIn 0.6s ease-in;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.image-caption {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0.5rem 1rem;
  background: rgba(0,0,0,0.7);
  color: #fff;
  font-size: 0.875rem;
}
</style>
```

**JavaScript for Image Generation:**

```javascript
// After story generation succeeds
async function handleStoryGenerated(response) {
  // Render story immediately (don't wait for image)
  renderStory(response);
  
  // Fire-and-forget image generation
  generateStoryImage(response);
}

async function generateStoryImage(storyData) {
  try {
    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await getAuthToken() ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        story_hash: storyData.metadata.story_hash,
        story_data: storyData
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Preload image
      const img = document.getElementById('story-image');
      img.onload = () => {
        document.getElementById('image-placeholder').style.display = 'none';
        img.style.display = 'block';
      };
      img.onerror = () => {
        // Show fallback gradient
        showFallbackImage(storyData.metadata.culture);
      };
      img.src = result.image_url;
      document.getElementById('story-image-panel').style.display = 'block';
    }
  } catch (error) {
    console.error('Image generation failed:', error);
    // Silently fail - story is still shown
  }
}

function showFallbackImage(culture) {
  // Culture-specific gradient colors
  const gradients = {
    egyptian: 'linear-gradient(135deg, #d4af37, #c9a227, #b8941f)',
    viking: 'linear-gradient(135deg, #4a5568, #2d3748, #1a202c)',
    chola: 'linear-gradient(135deg, #ff9933, #ff8800, #ff7700)',
    // ... more cultures
  };
  
  const placeholder = document.getElementById('image-placeholder');
  placeholder.style.background = gradients[culture] || 'linear-gradient(135deg, #667eea, #764ba2)';
  placeholder.innerHTML = '<div class="fallback-icon">🎨</div>';
}
```

---

### 3. Culture Pages Template

**File:** `cultures/{culture}.html`

**Template (reuse for all 24 cultures):**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>{{culture_display}} - Chronicles Story Engine</title>
  <!-- Include shared CSS/JS -->
</head>
<body>
  <!-- Include navbar -->
  
  <main class="culture-page">
    <header class="culture-header">
      <div class="culture-icon">{{icon}}</div>
      <h1>{{culture_display}}</h1>
      <p class="culture-period">{{time_period}}</p>
    </header>
    
    <section class="culture-overview">
      <h2>Historical Overview</h2>
      <p>{{overview_text}}</p>
    </section>
    
    <section class="culture-highlights">
      <h2>Key Features</h2>
      <ul>
        <li>{{highlight_1}}</li>
        <li>{{highlight_2}}</li>
        <li>{{highlight_3}}</li>
      </ul>
    </section>
    
    <section class="culture-stereotypes">
      <h2>Stereotypes to Avoid</h2>
      <div class="warning-box">
        <p>⚠️ Common tropes that misrepresent {{culture}}:</p>
        <ul>
          {{stereotype_list}}
        </ul>
      </div>
    </section>
    
    <section class="culture-voices">
      <h2>Voice Narration</h2>
      <p>Stories set in {{culture}} are narrated with <strong>{{voice_name}}</strong> 
         ({{voice_accent}} accent, Amazon Polly neural engine)</p>
      <audio controls>
        <source src="/samples/{{culture}}-voice-sample.mp3" type="audio/mpeg">
        Your browser does not support audio.
      </audio>
    </section>
    
    <section class="culture-stories">
      <h2>Example Stories</h2>
      <div class="story-grid">
        <!-- Dynamically loaded from database -->
      </div>
    </section>
    
    <section class="culture-generate">
      <h2>Generate Your {{culture_display}} Story</h2>
      <button onclick="location.href='/generate.html?culture={{culture}}'">
        Start Creating
      </button>
    </section>
  </main>
  
  <!-- Include footer -->
</body>
</html>
```

**Example: `cultures/egyptian.html`**

```html
<!-- Filled template -->
<div class="culture-icon">🏺</div>
<h1>Egyptian</h1>
<p class="culture-period">3,100–30 BCE</p>

<section class="culture-overview">
  <h2>Historical Overview</h2>
  <p>
    Ancient Egypt was far more than pyramids and pharaohs. The artisan village 
    of Deir el-Medina left detailed records of workers striking for better 
    rations — the first recorded labor strikes in history. Women could own 
    property, initiate divorce, and serve as priestesses. The economy ran on 
    grain redistribution through temple granaries, not coinage.
  </p>
</section>

<section class="culture-stereotypes">
  <h2>Stereotypes to Avoid</h2>
  <div class="warning-box">
    <p>⚠️ Common tropes that misrepresent Ancient Egypt:</p>
    <ul>
      <li>Pyramid-and-pharaoh tropes that reduce 3,000 years to monuments</li>
      <li>Exoticizing mummies and curses</li>
      <li>Portraying Egyptians as inherently mystical or magical</li>
      <li>Ignoring the multicultural reality (Persian, Greek, Roman rule)</li>
    </ul>
  </div>
</section>

<section class="culture-voices">
  <h2>Voice Narration</h2>
  <p>
    Stories set in Egyptian settings are narrated with <strong>Hala</strong> 
    (Arabic-accented English, Amazon Polly neural engine).
  </p>
</section>
```

---

### 4. Stories Page (`stories.html`)

**Purpose:** User's story history (requires authentication)

```html
<main class="stories-page">
  <h1>My Stories</h1>
  
  <!-- Auth required message -->
  <div id="auth-required" style="display:none">
    <p>Please sign in to view your story history.</p>
    <button onclick="showAuthModal()">Sign In</button>
  </div>
  
  <!-- Stories list (shown when authenticated) -->
  <div id="stories-list" style="display:none">
    <!-- Search/Filter -->
    <div class="filters">
      <input type="text" id="search-stories" placeholder="Search stories...">
      <select id="filter-culture">
        <option value="">All Cultures</option>
        <!-- Populated dynamically -->
      </select>
      <select id="filter-theme">
        <option value="">All Themes</option>
      </select>
    </div>
    
    <!-- Story Cards -->
    <div class="story-list" id="story-cards">
      <!-- Dynamically loaded -->
    </div>
  </div>
  
  <!-- Favorites Section -->
  <section class="favorites-section">
    <h2>⭐ Favorites</h2>
    <div class="story-list" id="favorite-cards">
      <!-- Dynamically loaded -->
    </div>
  </section>
</main>

<script>
async function loadUserStories() {
  const token = await getAuthToken();
  if (!token) {
    document.getElementById('auth-required').style.display = 'block';
    return;
  }
  
  const response = await fetch('/api/user/stories', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  const stories = await response.json();
  renderStoryCards(stories, 'story-cards');
  
  // Load favorites separately
  const favorites = stories.filter(s => s.is_favorite);
  renderStoryCards(favorites, 'favorite-cards');
}
</script>
```

---

## Image Generation Backend

### New Endpoint (`main.py`)

```python
from urllib.parse import quote
import hashlib

class ImageRequest(BaseModel):
    story_hash: str
    story_data: dict

# In-memory image cache
_image_cache: dict[str, dict] = {}

@app.post("/api/generate-image")
async def generate_image(request: ImageRequest):
    """Generate AI image for a story."""
    
    # Check cache first
    if request.story_hash in _image_cache:
        return _image_cache[request.story_hash]
    
    try:
        # Extract key details for prompt
        story_data = request.story_data
        metadata = story_data.get("metadata", {})
        
        # Location: setting text before first period
        setting = story_data.get("setting", "")
        location = setting.split(".")[0] if setting else "Ancient city"
        
        # Protagonist: first character name
        characters = story_data.get("characters", [])
        protagonist = characters[0].split(":")[0] if characters else "Figure"
        
        # Build image prompt
        prompt = (
            f"{location}, {metadata.get('culture_display', '')} "
            f"{metadata.get('timeline_display', '')} era, "
            f"{protagonist} in the foreground, cinematic lighting, "
            f"historically accurate clothing and architecture, atmospheric, "
            f"{metadata.get('theme_display', '')} mood, digital painting, "
            f"highly detailed"
        )
        
        # Generate deterministic seed from story_hash
        seed = abs(hash(request.story_hash)) % 9999
        
        # Build Pollinations image URL
        encoded_prompt = quote(prompt)
        image_url = (
            f"https://image.pollinations.ai/prompt/{encoded_prompt}"
            f"?width=1024&height=576&model=flux"
            f"&nologo=true&safe=true&seed={seed}"
        )
        
        # Cache result
        result = {
            "success": True,
            "image_url": image_url,
            "prompt_used": prompt,
            "seed": seed
        }
        _image_cache[request.story_hash] = result
        
        return result
        
    except Exception as e:
        logger.error(f"Image generation failed: {e}")
        return {
            "success": False,
            "error": str(e)
        }
```

---

## Styling Guidelines

### Color Palette

```css
:root {
  /* Primary colors */
  --primary-gold: #f0a500;
  --primary-gold-dark: #c98800;
  --primary-dark: #1a1a2e;
  --primary-darker: #0f0f1a;
  
  /* Accent colors */
  --accent-blue: #4a90d9;
  --accent-red: #d94a4a;
  --accent-green: #4ad991;
  
  /* Culture-specific colors */
  --culture-egyptian: #d4af37;  /* Gold */
  --culture-viking: #4a5568;    /* Steel */
  --culture-chola: #ff9933;     /* Saffron */
  --culture-japanese: #bc002d;  /* Crimson */
  --culture-roman: #8b0000;     /* Tyrian purple */
  
  /* UI colors */
  --text-primary: #ffffff;
  --text-secondary: #a0a0a0;
  --border-color: #333344;
  --background-gradient: linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%);
}
```

### Typography

```css
body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  line-height: 1.6;
  color: var(--text-primary);
}

h1, h2, h3, h4 {
  font-family: 'Playfair Display', serif;
  font-weight: 700;
  color: var(--primary-gold);
}

.story-title {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.story-setting {
  font-style: italic;
  color: var(--text-secondary);
  margin-bottom: 1rem;
}
```

---

## Implementation Priority

| Phase | Pages/Features | Estimated Time |
|-------|----------------|----------------|
| P1 | Update `generate.html` with image panel | 2 hours |
| P2 | Create shared navbar/footer components | 1 hour |
| P3 | Home page (`index.html`) | 2 hours |
| P4 | Auth modal + integration | 2 hours |
| P5 | Culture page template + 3 example cultures | 3 hours |
| P6 | Stories page (requires Supabase) | 3 hours |
| P7 | Remaining culture pages (21 more) | 4 hours |
| P8 | Timeline/Theme explorer pages | 3 hours |
| **Total** | | **20 hours** |

---

## Codebase Ethics Compliance

For all new frontend code:

1. **No AI Slop** - No comments like "This function renders the navbar"
2. **Comments Explain WHY** - Explain why we use shimmer placeholders, not what they do
3. **Modular Design** - Each page/component has single responsibility
4. **Type Hints** - JSDoc comments for all functions
5. **Docstrings** - File headers explain purpose
6. **Consistent Logging** - `console.log('[Chronicles] Component initialized')`
7. **Error Handling** - All fetch calls have try/catch with fallbacks
8. **No Dead Code** - Remove commented-out code before committing
9. **Readable Naming** - `generateStoryImage()` not `genImg()`
10. **DRY Principle** - Extract shared logic into `utils.js`

---

## Next Steps

1. **Immediate:** Add image panel to `generate.html`
2. **Short-term:** Create shared layout components
3. **Medium-term:** Build culture pages (start with 3-5 popular ones)
4. **Long-term:** Full Supabase integration for user accounts
