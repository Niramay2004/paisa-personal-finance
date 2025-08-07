-- ===============================================
-- DISABLE ROW LEVEL SECURITY FOR TESTING
-- Run this in Supabase Dashboard SQL Editor
-- ===============================================

-- Temporarily disable Row Level Security on all tables for testing
-- WARNING: This makes all data publicly accessible - only use for testing!

ALTER TABLE accounts DISABLE ROW LEVEL SECURITY;
ALTER TABLE categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE snapshots DISABLE ROW LEVEL SECURITY;
ALTER TABLE transfers DISABLE ROW LEVEL SECURITY;
ALTER TABLE income DISABLE ROW LEVEL SECURITY;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '⚠️  Row Level Security DISABLED for testing';
  RAISE NOTICE '🔓 All tables are now publicly accessible';
  RAISE NOTICE '📝 Remember to re-enable RLS after testing';
  RAISE NOTICE '🚀 You can now add accounts without authentication!';
END $$;
