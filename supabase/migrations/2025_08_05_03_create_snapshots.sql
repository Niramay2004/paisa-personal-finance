-- ===============================================
-- FRESH PAISA SCHEMA: Snapshots
-- Periodic account balance recordings for net worth tracking
-- ===============================================

CREATE TABLE snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  balance NUMERIC NOT NULL,
  snapshot_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for faster queries
CREATE INDEX idx_snapshots_user_id ON snapshots(user_id);
CREATE INDEX idx_snapshots_account_id ON snapshots(account_id);
CREATE INDEX idx_snapshots_date ON snapshots(snapshot_date);

-- Create composite index for user + date queries (common for analytics)
CREATE INDEX idx_snapshots_user_date ON snapshots(user_id, snapshot_date DESC);

-- Create unique constraint to prevent duplicate snapshots for same account on same date
CREATE UNIQUE INDEX idx_snapshots_account_date ON snapshots(account_id, snapshot_date);

-- RLS Policies
ALTER TABLE snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own snapshots" ON snapshots
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own snapshots" ON snapshots
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own snapshots" ON snapshots
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own snapshots" ON snapshots
  FOR DELETE USING (auth.uid() = user_id);
