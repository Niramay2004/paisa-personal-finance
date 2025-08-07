-- ===============================================
-- FRESH PAISA SCHEMA: Income
-- One-off or recurring income flows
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

-- Create indexes for faster queries
CREATE INDEX idx_income_user_id ON income(user_id);
CREATE INDEX idx_income_account_id ON income(account_id);
CREATE INDEX idx_income_timestamp ON income(timestamp);
CREATE INDEX idx_income_frequency ON income(frequency);

-- Create composite index for user + timestamp queries
CREATE INDEX idx_income_user_timestamp ON income(user_id, timestamp DESC);

-- RLS Policies
ALTER TABLE income ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own income" ON income
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own income" ON income
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own income" ON income
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own income" ON income
  FOR DELETE USING (auth.uid() = user_id);
