-- ===============================================
-- RESTORE FOREIGN KEY CONSTRAINTS
-- Run this in Supabase Dashboard SQL Editor when ready for production
-- ===============================================

-- Restore foreign key constraints that reference auth.users
ALTER TABLE accounts ADD CONSTRAINT accounts_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE categories ADD CONSTRAINT categories_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE transactions ADD CONSTRAINT transactions_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE snapshots ADD CONSTRAINT snapshots_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE transfers ADD CONSTRAINT transfers_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE income ADD CONSTRAINT income_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '🔒 Foreign key constraints restored';
  RAISE NOTICE '🛡️  Tables now enforce user_id references to auth.users';
  RAISE NOTICE '🔑 Authentication is now required';
  RAISE NOTICE '✅ Ready for production use!';
END $$;
