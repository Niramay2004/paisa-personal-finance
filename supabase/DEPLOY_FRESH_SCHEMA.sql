-- ===============================================
-- COMPLETE FRESH PAISA SCHEMA DEPLOYMENT
-- Run this single script in Supabase Dashboard SQL Editor
-- ===============================================

-- Clean slate: Drop existing tables if they exist
DROP TABLE IF EXISTS income CASCADE;
DROP TABLE IF EXISTS transfers CASCADE;
DROP TABLE IF EXISTS snapshots CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;

-- Drop views and functions
DROP VIEW IF EXISTS latest_account_balances CASCADE;
DROP VIEW IF EXISTS net_worth_current CASCADE;
DROP VIEW IF EXISTS liquid_cash_current CASCADE;
DROP FUNCTION IF EXISTS get_net_worth_history CASCADE;
DROP FUNCTION IF EXISTS get_spending_analysis CASCADE;
DROP FUNCTION IF EXISTS get_account_performance CASCADE;
DROP FUNCTION IF EXISTS get_monthly_income_summary CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;

-- ===============================================
-- 1. ACCOUNTS TABLE
-- ===============================================

CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('asset','liability')),
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_accounts_user_name ON accounts(user_id, name);
CREATE INDEX idx_accounts_type ON accounts(type);
CREATE INDEX idx_accounts_current ON accounts(is_current);

ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own accounts" ON accounts FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 2. CATEGORIES TABLE
-- ===============================================

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_categories_user_name ON categories(user_id, name);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own categories" ON categories FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 3. TRANSACTIONS TABLE
-- ===============================================

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id),
  amount NUMERIC NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_timestamp ON transactions(timestamp);
CREATE INDEX idx_transactions_user_timestamp ON transactions(user_id, timestamp DESC);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own transactions" ON transactions FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 4. SNAPSHOTS TABLE
-- ===============================================

CREATE TABLE snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  balance NUMERIC NOT NULL,
  snapshot_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_snapshots_user_id ON snapshots(user_id);
CREATE INDEX idx_snapshots_account_id ON snapshots(account_id);
CREATE INDEX idx_snapshots_date ON snapshots(snapshot_date);
CREATE INDEX idx_snapshots_user_date ON snapshots(user_id, snapshot_date DESC);
CREATE UNIQUE INDEX idx_snapshots_account_date ON snapshots(account_id, snapshot_date);

ALTER TABLE snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own snapshots" ON snapshots FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 5. TRANSFERS TABLE
-- ===============================================

CREATE TABLE transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  from_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  to_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  timestamp TIMESTAMPTZ NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE transfers ADD CONSTRAINT transfers_different_accounts CHECK (from_account_id != to_account_id);

CREATE INDEX idx_transfers_user_id ON transfers(user_id);
CREATE INDEX idx_transfers_timestamp ON transfers(timestamp);
CREATE INDEX idx_transfers_user_timestamp ON transfers(user_id, timestamp DESC);

ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own transfers" ON transfers FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 6. INCOME TABLE
-- ===============================================

CREATE TABLE income (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  timestamp TIMESTAMPTZ NOT NULL,
  frequency TEXT CHECK (frequency IN ('one-off','daily','weekly','monthly','yearly')),
  description TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_income_user_id ON income(user_id);
CREATE INDEX idx_income_timestamp ON income(timestamp);
CREATE INDEX idx_income_user_timestamp ON income(user_id, timestamp DESC);

ALTER TABLE income ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own income" ON income FOR ALL USING (auth.uid() = user_id);

-- ===============================================
-- 7. UTILITY FUNCTIONS
-- ===============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===============================================
-- 8. ANALYTICS VIEWS
-- ===============================================

CREATE OR REPLACE VIEW latest_account_balances AS
SELECT DISTINCT ON (s.account_id)
  s.account_id,
  s.balance,
  s.snapshot_date,
  a.name as account_name,
  a.type as account_type,
  a.is_current,
  a.user_id
FROM snapshots s
JOIN accounts a ON s.account_id = a.id
ORDER BY s.account_id, s.snapshot_date DESC;

CREATE OR REPLACE VIEW net_worth_current AS
SELECT 
  user_id,
  SUM(CASE WHEN account_type = 'asset' THEN balance ELSE 0 END) as total_assets,
  SUM(CASE WHEN account_type = 'liability' THEN ABS(balance) ELSE 0 END) as total_liabilities,
  SUM(CASE WHEN account_type = 'asset' THEN balance 
           WHEN account_type = 'liability' THEN balance 
           ELSE 0 END) as net_worth
FROM latest_account_balances
GROUP BY user_id;

CREATE OR REPLACE VIEW liquid_cash_current AS
SELECT 
  user_id,
  SUM(CASE WHEN account_type = 'asset' AND is_current THEN balance ELSE 0 END) as liquid_assets,
  SUM(CASE WHEN account_type = 'liability' AND is_current THEN ABS(balance) ELSE 0 END) as current_liabilities,
  SUM(CASE WHEN account_type = 'asset' AND is_current THEN balance 
           WHEN account_type = 'liability' AND is_current THEN balance 
           ELSE 0 END) as liquid_cash
FROM latest_account_balances
GROUP BY user_id;

-- ===============================================
-- 9. ANALYTICS FUNCTIONS
-- ===============================================

CREATE OR REPLACE FUNCTION get_net_worth_history(
  target_user_id UUID,
  months_back INTEGER DEFAULT 12
)
RETURNS TABLE (
  snapshot_date DATE,
  total_assets NUMERIC,
  total_liabilities NUMERIC,
  net_worth NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.snapshot_date,
    SUM(CASE WHEN a.type = 'asset' THEN s.balance ELSE 0 END) as total_assets,
    SUM(CASE WHEN a.type = 'liability' THEN ABS(s.balance) ELSE 0 END) as total_liabilities,
    SUM(CASE WHEN a.type = 'asset' THEN s.balance 
             WHEN a.type = 'liability' THEN s.balance 
             ELSE 0 END) as net_worth
  FROM snapshots s
  JOIN accounts a ON s.account_id = a.id
  WHERE s.user_id = target_user_id
    AND s.snapshot_date >= CURRENT_DATE - INTERVAL '1 month' * months_back
  GROUP BY s.snapshot_date
  ORDER BY s.snapshot_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_spending_analysis(
  target_user_id UUID,
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  category_name TEXT,
  total_spent NUMERIC,
  transaction_count BIGINT,
  avg_transaction NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(c.name, 'Uncategorized') as category_name,
    SUM(ABS(t.amount)) as total_spent,
    COUNT(t.id) as transaction_count,
    AVG(ABS(t.amount)) as avg_transaction
  FROM transactions t
  LEFT JOIN categories c ON t.category_id = c.id
  WHERE t.user_id = target_user_id
    AND t.amount < 0
    AND DATE(t.timestamp) BETWEEN start_date AND end_date
  GROUP BY c.name
  ORDER BY total_spent DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===============================================
-- SUCCESS MESSAGE
-- ===============================================

DO $$
BEGIN
  RAISE NOTICE '🎉 Fresh Paisa Schema Deployed Successfully!';
  RAISE NOTICE '✅ Tables: accounts, categories, transactions, snapshots, transfers, income';
  RAISE NOTICE '✅ Views: latest_account_balances, net_worth_current, liquid_cash_current';  
  RAISE NOTICE '✅ Functions: get_net_worth_history, get_spending_analysis';
  RAISE NOTICE '✅ Security: Row Level Security enabled on all tables';
  RAISE NOTICE '🚀 Ready for fresh-paisa.ts service integration!';
END $$;
