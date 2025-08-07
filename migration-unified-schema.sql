-- Migration: Create unified financial tracking tables
-- This creates the new flexible schema while preserving existing data

-- 1. Create accounts table for account definitions
CREATE TABLE IF NOT EXISTS accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability')),
  subtype TEXT NOT NULL, -- 'cash', 'investment', 'credit_card', 'loan', 'checking', 'savings', etc.
  is_current BOOLEAN DEFAULT false, -- Current asset/liability vs long-term
  is_liquid BOOLEAN DEFAULT false, -- How easily accessible the funds are
  metadata JSONB DEFAULT '{}', -- Flexible storage for account-specific data
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create unified financial snapshots table
CREATE TABLE IF NOT EXISTS financial_snapshots_unified (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- 3. Create account balances table (replaces fixed columns)
CREATE TABLE IF NOT EXISTS account_balances_unified (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES financial_snapshots_unified(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  balance DECIMAL(15,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(snapshot_id, account_id)
);

-- 4. Create cash flow entries table (for future transaction tracking)
CREATE TABLE IF NOT EXISTS cash_flow_entries_unified (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES financial_snapshots_unified(id) ON DELETE CASCADE,
  from_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  to_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  amount DECIMAL(15,2) NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense', 'transfer', 'adjustment')),
  description TEXT NOT NULL,
  category_id UUID REFERENCES account_categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_active ON accounts(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_financial_snapshots_unified_user_date ON financial_snapshots_unified(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_account_balances_unified_snapshot ON account_balances_unified(snapshot_id);
CREATE INDEX IF NOT EXISTS idx_account_balances_unified_account ON account_balances_unified(account_id);
CREATE INDEX IF NOT EXISTS idx_cash_flow_entries_unified_snapshot ON cash_flow_entries_unified(snapshot_id);

-- 6. Add RLS policies
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_snapshots_unified ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_balances_unified ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_flow_entries_unified ENABLE ROW LEVEL SECURITY;

-- Accounts policies
CREATE POLICY "Users can manage their own accounts" ON accounts
  FOR ALL USING (auth.uid() = user_id);

-- Financial snapshots policies
CREATE POLICY "Users can manage their own unified snapshots" ON financial_snapshots_unified
  FOR ALL USING (auth.uid() = user_id);

-- Account balances policies
CREATE POLICY "Users can manage account balances for their snapshots" ON account_balances_unified
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM financial_snapshots_unified 
      WHERE id = snapshot_id AND user_id = auth.uid()
    )
  );

-- Cash flow entries policies
CREATE POLICY "Users can manage cash flow entries for their snapshots" ON cash_flow_entries_unified
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM financial_snapshots_unified 
      WHERE id = snapshot_id AND user_id = auth.uid()
    )
  );

-- 7. Add update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_financial_snapshots_unified_updated_at BEFORE UPDATE ON financial_snapshots_unified
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. Create a view that mimics the old financial_snapshots structure for compatibility
CREATE OR REPLACE VIEW financial_snapshots_legacy_view AS
SELECT 
  fs.id,
  fs.user_id,
  fs.date,
  fs.created_at,
  fs.updated_at,
  MAX(CASE WHEN a.subtype = 'cash' THEN ab.balance END) as cash,
  MAX(CASE WHEN a.subtype = 'investment' THEN ab.balance END) as investments,
  MAX(CASE WHEN a.subtype = 'loan' AND a.name ILIKE '%student%' THEN ab.balance END) as student_loan,
  MAX(CASE WHEN a.subtype = 'credit_card' THEN ab.balance END) as credit_card_debt,
  (
    COALESCE(SUM(CASE WHEN a.account_type = 'asset' THEN ab.balance END), 0) -
    COALESCE(SUM(CASE WHEN a.account_type = 'liability' THEN ab.balance END), 0)
  ) as net_worth
FROM financial_snapshots_unified fs
LEFT JOIN account_balances_unified ab ON fs.id = ab.snapshot_id
LEFT JOIN accounts a ON ab.account_id = a.id
GROUP BY fs.id, fs.user_id, fs.date, fs.created_at, fs.updated_at;

-- 9. Create function to seed default accounts for a user
CREATE OR REPLACE FUNCTION create_default_accounts_for_user(p_user_id UUID)
RETURNS TABLE(account_id UUID, account_name TEXT, account_subtype TEXT) AS $$
DECLARE
  cash_account_id UUID;
  investment_account_id UUID;
  student_loan_account_id UUID;
  credit_card_account_id UUID;
BEGIN
  -- Create default accounts
  INSERT INTO accounts (user_id, name, account_type, subtype, is_current, is_liquid)
  VALUES 
    (p_user_id, 'Cash & Checking', 'asset', 'cash', true, true),
    (p_user_id, 'Investment Portfolio', 'asset', 'investment', false, false),
    (p_user_id, 'Student Loans', 'liability', 'loan', false, false),
    (p_user_id, 'Credit Cards', 'liability', 'credit_card', true, false)
  RETURNING id INTO cash_account_id, investment_account_id, student_loan_account_id, credit_card_account_id;
  
  -- Return the created accounts
  RETURN QUERY
  SELECT a.id, a.name, a.subtype
  FROM accounts a 
  WHERE a.user_id = p_user_id 
  AND a.created_at >= NOW() - INTERVAL '1 minute'
  ORDER BY a.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON accounts TO authenticated;
GRANT ALL ON financial_snapshots_unified TO authenticated;
GRANT ALL ON account_balances_unified TO authenticated;
GRANT ALL ON cash_flow_entries_unified TO authenticated;
GRANT SELECT ON financial_snapshots_legacy_view TO authenticated;
GRANT EXECUTE ON FUNCTION create_default_accounts_for_user(UUID) TO authenticated;
