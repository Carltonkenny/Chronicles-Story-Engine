-- ================================================================
-- Chronicles Story Engine - RLS Policy Cleanup
-- ================================================================
-- This removes the duplicate "Users manage own" policies
-- Keep the specific CRUD policies instead
-- ================================================================

-- Drop the duplicate "ALL" policies (redundant with specific CRUD policies)
DROP POLICY IF EXISTS "Users manage own stories" ON public.stories;
DROP POLICY IF EXISTS "Users manage own characters" ON public.characters;

-- Verify cleanup
SELECT policyname, tablename, cmd 
FROM pg_policies 
WHERE schemaname = 'public' 
ORDER BY tablename, policyname;
