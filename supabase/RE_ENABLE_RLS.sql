-- ===============================================
-- RE-ENABLE ROW LEVEL SECURITY
-- Run this in Supabase Dashboard SQL Editor when ready to test with auth
-- ===============================================

-- Re-enable Row Level Security on all tables
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE income ENABLE ROW LEVEL SECURITY;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '🔒 Row Level Security RE-ENABLED';
  RAISE NOTICE '🛡️  All tables are now protected by RLS policies';
  RAISE NOTICE '🔑 Authentication is now required to access data';
  RAISE NOTICE '✅ Ready for production use!';
END $$;
