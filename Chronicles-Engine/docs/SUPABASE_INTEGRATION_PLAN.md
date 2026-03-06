# Supabase Integration Plan

## Overview

Add user authentication, story persistence, and user memory to Chronicles Story Engine using Supabase (PostgreSQL + Auth + Storage).

---

## Phase 1: Supabase Setup

### 1.1 Create Supabase Project

1. Go to https://supabase.com
2. Create new project: `chronicles-engine`
3. Choose region: **Singapore (ap-southeast-1)** - matches Polly region
4. Set database password (save to password manager)

### 1.2 Get Credentials

Add to `.env`:
```bash
# Supabase Configuration
SUPABASE_URL=https://xyz.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...  # Public key for frontend
SUPABASE_SERVICE_KEY=eyJhbGc...  # Secret key for backend ONLY
```

### 1.3 Database Schema

Run in Supabase SQL Editor:

```sql
-- ============================================
-- EXTEND SUPABASE AUTH WITH PROFILES
-- ============================================

create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  avatar_url text,
  subscription_tier text default 'free' check (subscription_tier in ('free', 'premium', 'patron')),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Trigger to create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- STORY HISTORY TABLE
-- ============================================

create table public.stories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  
  -- Request parameters
  seed_idea text not null,
  culture text not null,
  timeline text not null,
  theme text not null,
  
  -- Generated content
  title text not null,
  setting text not null,
  characters jsonb default '[]',  -- Store as JSON array
  story text not null,
  theme_reflection text default '',
  stereotypes_flagged jsonb default '[]',
  
  -- Metadata
  word_count integer,
  story_hash text unique,  -- For deduplication
  culture_display text,
  timeline_display text,
  theme_display text,
  
  -- Timestamps
  created_at timestamp with time zone default now(),
  is_favorite boolean default false
);

-- Index for fast user story lookup
create index idx_stories_user_id on public.stories(user_id);
create index idx_stories_created_at on public.stories(created_at desc);
create index idx_stories_hash on public.stories(story_hash);

-- ============================================
-- FAVORITES TABLE (alternative to boolean flag)
-- ============================================

create table public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  story_id uuid references public.stories(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(user_id, story_id)  -- Prevent duplicate favorites
);

-- ============================================
-- USER PREFERENCES TABLE
-- ============================================

create table public.user_preferences (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  default_culture text,
  default_timeline text,
  default_theme text,
  audio_enabled boolean default true,
  auto_play_audio boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- ============================================
-- AUDIO STORAGE (S3-compatible)
-- ============================================

-- Create storage bucket via Supabase dashboard:
-- Bucket name: 'story-audio'
-- Public: false (authenticated users only)
-- File size limit: 10MB

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

alter table public.profiles enable row level security;
alter table public.stories enable row level security;
alter table public.favorites enable row level security;
alter table public.user_preferences enable row level security;

-- Profiles: users can only see/edit their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Stories: users can see/create/edit their own stories
create policy "Users can view own stories"
  on public.stories for select
  using (auth.uid() = user_id);

create policy "Users can create own stories"
  on public.stories for insert
  with check (auth.uid() = user_id);

create policy "Users can update own stories"
  on public.stories for update
  using (auth.uid() = user_id);

create policy "Users can delete own stories"
  on public.stories for delete
  using (auth.uid() = user_id);

-- Favorites: users manage their own favorites
create policy "Users can view own favorites"
  on public.favorites for select
  using (auth.uid() = user_id);

create policy "Users can manage own favorites"
  on public.favorites for all
  using (auth.uid() = user_id);

-- Preferences: users manage their own preferences
create policy "Users can view own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can manage own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id);

-- ============================================
-- PUBLIC STORIES (for showcase/gallery)
-- ============================================

-- View for public story showcase (opt-in by users)
create view public.showcase_stories as
select 
  s.id, s.title, s.setting, s.story, s.word_count,
  s.culture_display, s.timeline_display, s.theme_display,
  s.created_at,
  p.full_name as author_name
from public.stories s
join public.profiles p on s.user_id = p.id
where s.is_favorite = true  -- Users can "publish" by favoriting
order by s.created_at desc
limit 100;
```

---

## Phase 2: Backend Integration

### 2.1 Install Dependencies

```bash
pip install supabase
```

### 2.2 Create `backend/database.py`

```python
"""
Supabase Database Client
========================
Handles all database operations for Chronicles Story Engine.
"""

from supabase import create_client, Client
from typing import Optional
import logging

from config import CONFIG

logger = logging.getLogger("chronicles-db")


class DatabaseClient:
    """Supabase database client with story and user operations."""
    
    def __init__(self):
        """Initialize Supabase client."""
        if not CONFIG.SUPABASE_URL or not CONFIG.SUPABASE_SERVICE_KEY:
            logger.warning("Supabase credentials missing, database features disabled")
            self.available = False
            return
        
        try:
            self.client: Client = create_client(
                CONFIG.SUPABASE_URL,
                CONFIG.SUPABASE_SERVICE_KEY
            )
            self.available = True
            logger.info("Supabase database client initialized")
        except Exception as e:
            logger.error(f"Supabase initialization failed: {e}")
            self.available = False
    
    def save_story(self, user_id: str, story_data: dict) -> Optional[str]:
        """
        Save story to database.
        
        Args:
            user_id: Supabase auth user ID
            story_data: Full story response dict
            
        Returns:
            Story ID if successful, None otherwise
        """
        if not self.available:
            return None
        
        try:
            result = self.client.table("stories").insert({
                "user_id": user_id,
                "seed_idea": story_data.get("seed_idea", ""),
                "culture": story_data.get("culture", ""),
                "timeline": story_data.get("timeline", ""),
                "theme": story_data.get("theme", ""),
                "title": story_data.get("title", ""),
                "setting": story_data.get("setting", ""),
                "characters": story_data.get("characters", []),
                "story": story_data.get("story", ""),
                "theme_reflection": story_data.get("theme_reflection", ""),
                "stereotypes_flagged": story_data.get("stereotypes_flagged", []),
                "word_count": story_data.get("word_count", 0),
                "story_hash": story_data.get("metadata", {}).get("story_hash", ""),
                "culture_display": story_data.get("metadata", {}).get("culture_display", ""),
                "timeline_display": story_data.get("metadata", {}).get("timeline_display", ""),
                "theme_display": story_data.get("metadata", {}).get("theme_display", ""),
            }).execute()
            
            story_id = result.data[0]["id"]
            logger.info(f"Story saved: {story_id[:8]}... for user {user_id[:8]}...")
            return story_id
            
        except Exception as e:
            logger.error(f"Failed to save story: {e}")
            return None
    
    def get_user_stories(self, user_id: str, limit: int = 50) -> list:
        """
        Get user's story history.
        
        Args:
            user_id: Supabase auth user ID
            limit: Maximum stories to return
            
        Returns:
            List of story dicts, newest first
        """
        if not self.available:
            return []
        
        try:
            result = self.client.table("stories")\
                .select("*")\
                .eq("user_id", user_id)\
                .order("created_at", desc=True)\
                .limit(limit)\
                .execute()
            
            return result.data or []
            
        except Exception as e:
            logger.error(f"Failed to fetch user stories: {e}")
            return []
    
    def get_story_by_hash(self, story_hash: str) -> Optional[dict]:
        """
        Get story by hash (for deduplication).
        
        Args:
            story_hash: SHA-256 hash of story content
            
        Returns:
            Story dict if found, None otherwise
        """
        if not self.available:
            return None
        
        try:
            result = self.client.table("stories")\
                .select("*")\
                .eq("story_hash", story_hash)\
                .execute()
            
            return result.data[0] if result.data else None
            
        except Exception as e:
            logger.error(f"Failed to fetch story by hash: {e}")
            return None
    
    def toggle_favorite(self, user_id: str, story_id: str) -> bool:
        """
        Toggle story favorite status.
        
        Args:
            user_id: Supabase auth user ID
            story_id: Story ID to toggle
            
        Returns:
            True if favorited, False if unfavorited
        """
        if not self.available:
            return False
        
        try:
            # Get current status
            result = self.client.table("stories")\
                .select("is_favorite")\
                .eq("id", story_id)\
                .eq("user_id", user_id)\
                .execute()
            
            if not result.data:
                return False
            
            current_status = result.data[0]["is_favorite"]
            new_status = not current_status
            
            # Update
            self.client.table("stories")\
                .update({"is_favorite": new_status})\
                .eq("id", story_id)\
                .eq("user_id", user_id)\
                .execute()
            
            logger.info(f"Story {story_id[:8]}... favorite: {new_status}")
            return new_status
            
        except Exception as e:
            logger.error(f"Failed to toggle favorite: {e}")
            return False
    
    def get_user_preferences(self, user_id: str) -> dict:
        """
        Get user preferences.
        
        Args:
            user_id: Supabase auth user ID
            
        Returns:
            Preferences dict with defaults
        """
        if not self.available:
            return self._default_preferences()
        
        try:
            result = self.client.table("user_preferences")\
                .select("*")\
                .eq("user_id", user_id)\
                .execute()
            
            if result.data:
                return result.data[0]
            
            # Create default preferences
            self.client.table("user_preferences").insert({
                "user_id": user_id
            }).execute()
            
            return self._default_preferences()
            
        except Exception as e:
            logger.error(f"Failed to fetch preferences: {e}")
            return self._default_preferences()
    
    def update_preferences(self, user_id: str, preferences: dict) -> bool:
        """
        Update user preferences.
        
        Args:
            user_id: Supabase auth user ID
            preferences: Dict of preference updates
            
        Returns:
            True if successful
        """
        if not self.available:
            return False
        
        try:
            self.client.table("user_preferences")\
                .update(preferences)\
                .eq("user_id", user_id)\
                .execute()
            
            logger.info(f"User {user_id[:8]}... preferences updated")
            return True
            
        except Exception as e:
            logger.error(f"Failed to update preferences: {e}")
            return False
    
    def _default_preferences(self) -> dict:
        """Return default user preferences."""
        return {
            "default_culture": None,
            "default_timeline": None,
            "default_theme": None,
            "audio_enabled": True,
            "auto_play_audio": False,
        }


# Global database client instance
db = DatabaseClient()
```

### 2.3 Update `main.py` for Auth

```python
# Add to imports
from database import db
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi import Depends

security = HTTPBearer()


async def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(security)
) -> Optional[str]:
    """
    Verify JWT token from Supabase Auth.
    
    Returns user ID if valid, None otherwise.
    """
    if not db.available:
        return None
    
    token = creds.credentials
    
    try:
        user = db.client.auth.get_user(token)
        return user.user.id
    except Exception:
        return None  # Allow anonymous usage


# Update story generation endpoint
@app.post("/generate-story", response_model=StoryGenerationResponse)
async def create_story(
    request: StoryGenerationRequest,
    user_id: Optional[str] = Depends(get_current_user)  # Optional auth
):
    """Generate story and save to database if authenticated."""
    
    # ... existing story generation code ...
    
    # Save to database if user is authenticated
    if user_id and db.available:
        # Check for duplicate (by story_hash)
        existing = db.get_story_by_hash(response.metadata["story_hash"])
        if not existing:
            db.save_story(user_id, response.model_dump())
    
    return response
```

---

## Phase 3: Frontend Authentication

### 3.1 Add Supabase JS Client

In `index.html` (or create new `auth.html`):

```html
<!-- Add to <head> -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
```

### 3.2 Create `auth.js`

```javascript
// Initialize Supabase client
const SUPABASE_URL = 'https://xyz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGc...';  // From Supabase dashboard

const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Auth state management
let currentUser = null;

// Check auth on page load
supabase.auth.getSession().then(({ data: { session } }) => {
  currentUser = session?.user || null;
  updateUIForAuth(currentUser);
});

// Listen for auth changes
supabase.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user || null;
  updateUIForAuth(currentUser);
});

// Sign up function
async function signUp(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }
    }
  });
  
  if (error) throw error;
  return data;
}

// Sign in function
async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) throw error;
  return data;
}

// Sign out function
async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Get JWT token for API calls
async function getAuthToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

// Update UI based on auth state
function updateUIForAuth(user) {
  const authButtons = document.getElementById('auth-buttons');
  const userMenu = document.getElementById('user-menu');
  
  if (user) {
    authButtons.style.display = 'none';
    userMenu.style.display = 'block';
    document.getElementById('user-email').textContent = user.email;
    
    // Load user's story history
    loadUserStories();
  } else {
    authButtons.style.display = 'block';
    userMenu.style.display = 'none';
  }
}

// Load user's story history
async function loadUserStories() {
  const token = await getAuthToken();
  const response = await fetch('/api/user/stories', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const stories = await response.json();
  renderStoryHistory(stories);
}
```

---

## Phase 4: API Endpoints for User Data

### 4.1 Add to `main.py`

```python
@app.get("/api/user/stories")
async def get_user_stories(
    user_id: Optional[str] = Depends(get_current_user)
):
    """Get authenticated user's story history."""
    if not user_id or not db.available:
        return []
    
    return db.get_user_stories(user_id)


@app.post("/api/user/stories/{story_id}/favorite")
async def toggle_favorite(
    story_id: str,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Toggle story favorite status."""
    if not user_id or not db.available:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    success = db.toggle_favorite(user_id, story_id)
    return {"success": success}


@app.get("/api/user/preferences")
async def get_preferences(
    user_id: Optional[str] = Depends(get_current_user)
):
    """Get user preferences."""
    if not user_id or not db.available:
        return {}
    
    return db.get_user_preferences(user_id)


@app.put("/api/user/preferences")
async def update_preferences(
    preferences: dict,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Update user preferences."""
    if not user_id or not db.available:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    success = db.update_preferences(user_id, preferences)
    return {"success": success}
```

---

## Phase 5: Storage for Audio Files

### 5.1 Upload Audio to Supabase Storage

```python
# In tasks.py, after generating audio
def save_audio_to_storage(story_hash: str, audio_data: bytes):
    """Upload audio to Supabase Storage bucket."""
    if not db.available:
        return
    
    try:
        db.client.storage.from_("story-audio").upload(
            f"{story_hash}.mp3",
            audio_data,
            {"content-type": "audio/mpeg"}
        )
        logger.info(f"Audio uploaded to storage: {story_hash[:8]}...")
    except Exception as e:
        logger.error(f"Failed to upload audio to storage: {e}")
```

---

## Migration Path

### Option A: Gradual Migration (Recommended)

1. Keep existing in-memory cache
2. Add database as secondary storage
3. Users can opt-in to accounts
4. Anonymous users continue with cache-only

### Option B: Hard Cutover

1. Deploy database schema
2. Require auth for all story generation
3. Migrate cache entries to database (if possible)

---

## Security Considerations

1. **Never expose SERVICE_KEY in frontend** - only ANON_KEY
2. **Enable RLS on all tables** - users can only access their own data
3. **Rate limit auth endpoints** - prevent brute force
4. **Validate JWT tokens server-side** - don't trust client claims
5. **Use HTTPS everywhere** - Supabase enforces this

---

## Testing Checklist

- [ ] User can sign up with email/password
- [ ] User can sign in
- [ ] User can sign out
- [ ] Story saved to database on generation
- [ ] User can view story history
- [ ] User can favorite/unfavorite stories
- [ ] User preferences persist across sessions
- [ ] Audio files upload to storage bucket
- [ ] RLS policies prevent cross-user access
- [ ] Anonymous users can still generate stories

---

## Estimated Timeline

| Phase | Tasks | Time |
|-------|-------|------|
| Phase 1 | Supabase setup, schema | 1 hour |
| Phase 2 | Backend client, auth | 2-3 hours |
| Phase 3 | Frontend auth UI | 2 hours |
| Phase 4 | API endpoints | 1 hour |
| Phase 5 | Storage integration | 1 hour |
| Testing | Full integration testing | 2 hours |
| **Total** | | **9-11 hours** |
