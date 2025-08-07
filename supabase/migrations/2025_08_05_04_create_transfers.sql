-- ===============================================
-- FRESH PAISA SCHEMA: Transfers
-- Zero-sum money movements between two accounts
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

-- Ensure from and to accounts are different
ALTER TABLE transfers ADD CONSTRAINT transfers_different_accounts 
  CHECK (from_account_id != to_account_id);

-- Create indexes for faster queries
CREATE INDEX idx_transfers_user_id ON transfers(user_id);
CREATE INDEX idx_transfers_from_account ON transfers(from_account_id);
CREATE INDEX idx_transfers_to_account ON transfers(to_account_id);
CREATE INDEX idx_transfers_timestamp ON transfers(timestamp);

-- Create composite index for user + timestamp queries
CREATE INDEX idx_transfers_user_timestamp ON transfers(user_id, timestamp DESC);

-- RLS Policies
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transfers" ON transfers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transfers" ON transfers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own transfers" ON transfers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transfers" ON transfers
  FOR DELETE USING (auth.uid() = user_id);
