-- ===============================================
-- REMOVE FOREIGN KEY CONSTRAINTS FOR TESTING
-- Run this in Supabase Dashboard SQL Editor
-- ===============================================

-- Remove foreign key constraints that reference auth.users
ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_user_id_fkey;
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_user_id_fkey;
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_user_id_fkey;
ALTER TABLE snapshots DROP CONSTRAINT IF EXISTS snapshots_user_id_fkey;
ALTER TABLE transfers DROP CONSTRAINT IF EXISTS transfers_user_id_fkey;
ALTER TABLE income DROP CONSTRAINT IF EXISTS income_user_id_fkey;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '🔓 Foreign key constraints removed for testing';
  RAISE NOTICE '⚠️  Tables no longer enforce user_id references to auth.users';
  RAISE NOTICE '📝 You can now insert records with any user_id';
  RAISE NOTICE '🚀 Ready for testing without authentication!';
END $$;
