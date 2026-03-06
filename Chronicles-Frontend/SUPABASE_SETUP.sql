-- ================================================================
-- Chronicles Story Engine - Supabase Database Setup
-- ================================================================
-- Run this SQL in your Supabase SQL Editor to set up:
-- 1. Stories table with RLS (Row Level Security)
-- 2. Characters table with RLS
-- 3. Google OAuth configuration notes
-- ================================================================

-- ================================================================
-- STEP 1: CREATE TABLES
-- ================================================================

-- Stories table - stores user's generated stories
CREATE TABLE IF NOT EXISTS public.stories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users NOT NULL,
  story_hash TEXT UNIQUE,
  title TEXT NOT NULL,
  seed_idea TEXT,
  culture TEXT,
  timeline TEXT,
  theme TEXT,
  setting_text TEXT,
  narrative_text TEXT NOT NULL,
  theme_reflection TEXT,
  word_count INTEGER,
  audio_url TEXT,
  setting_image_url TEXT,
  visual_prompts JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Characters table - stores character images and data
CREATE TABLE IF NOT EXISTS public.characters (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  story_hash TEXT REFERENCES public.stories(story_hash) ON DELETE CASCADE,
  name TEXT NOT NULL,
  descriptor TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ================================================================
-- STEP 2: ENABLE ROW LEVEL SECURITY (RLS)
-- ================================================================

-- Enable RLS on both tables
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

-- ================================================================
-- STEP 3: CREATE RLS POLICIES
-- ================================================================

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can insert own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can update own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can delete own stories" ON public.stories;

DROP POLICY IF EXISTS "Users can view own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can insert own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can update own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can delete own characters" ON public.characters;

-- Stories Policies
CREATE POLICY "Users can view own stories"
  ON public.stories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own stories"
  ON public.stories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own stories"
  ON public.stories FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own stories"
  ON public.stories FOR DELETE
  USING (auth.uid() = user_id);

-- Characters Policies
CREATE POLICY "Users can view own characters"
  ON public.characters FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.stories
      WHERE stories.story_hash = characters.story_hash
      AND stories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own characters"
  ON public.characters FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.stories
      WHERE stories.story_hash = characters.story_hash
      AND stories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own characters"
  ON public.characters FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.stories
      WHERE stories.story_hash = characters.story_hash
      AND stories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own characters"
  ON public.characters FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.stories
      WHERE stories.story_hash = characters.story_hash
      AND stories.user_id = auth.uid()
    )
  );

-- ================================================================
-- STEP 4: CREATE INDEXES FOR PERFORMANCE
-- ================================================================

CREATE INDEX IF NOT EXISTS idx_stories_user_id ON public.stories(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_story_hash ON public.stories(story_hash);
CREATE INDEX IF NOT EXISTS idx_stories_created_at ON public.stories(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_characters_story_hash ON public.characters(story_hash);

-- ================================================================
-- STEP 5: CREATE TRIGGERS FOR AUTO-UPDATE
-- ================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for stories table
DROP TRIGGER IF EXISTS update_stories_updated_at ON public.stories;
CREATE TRIGGER update_stories_updated_at
    BEFORE UPDATE ON public.stories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ================================================================
-- STEP 6: GOOGLE OAUTH CONFIGURATION
-- ================================================================

-- IMPORTANT: To enable Google OAuth, you need to:
-- 1. Go to Google Cloud Console: https://console.cloud.google.com/
-- 2. Create a new project or select existing
-- 3. Enable Google+ API
-- 4. Create OAuth 2.0 credentials
-- 5. Add authorized redirect URI:
--    https://nuqdlvfiomcymnxwknlm.supabase.co/auth/v1/callback
-- 6. Copy Client ID and Client Secret
-- 7. Go to Supabase Dashboard → Authentication → Providers
-- 8. Enable Google provider and paste credentials
-- 9. Save and test

-- ================================================================
-- STEP 7: EMAIL TEMPLATES (Optional Customization)
-- ================================================================

-- To customize email templates in Supabase:
-- 1. Go to Supabase Dashboard → Authentication → Email Templates
-- 2. Customize "Confirm signup" email
-- 3. Customize "Reset password" email
-- 4. Add your branding and custom messages

-- Example: Custom password reset email template
-- (This is configured in Supabase dashboard, not via SQL)

-- ================================================================
-- STEP 8: TEST THE SETUP
-- ================================================================

-- Verify tables created
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name IN ('stories', 'characters');

-- Verify RLS enabled
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public' AND tablename IN ('stories', 'characters');

-- Verify policies created
SELECT policyname, tablename, cmd FROM pg_policies 
WHERE schemaname = 'public' AND tablename IN ('stories', 'characters');

-- ================================================================
-- USAGE NOTES
-- ================================================================

-- 1. All user data is isolated by user_id via RLS
-- 2. Users can ONLY access their own stories/characters
-- 3. Google OAuth users are stored in auth.users table
-- 4. Email confirmation is required by default (can be disabled)
-- 5. Password reset links expire after 24 hours (default)

-- ================================================================
-- CLEANUP (DANGER - DROPS ALL DATA)
-- ================================================================

-- To reset everything (UNCOMMENT WITH CAUTION):
-- DROP TABLE IF EXISTS public.characters CASCADE;
-- DROP TABLE IF EXISTS public.stories CASCADE;
