-- ===============================================
-- FRESH PAISA SCHEMA: Categories
-- User-defined labels for accounts and transactions
-- ===============================================

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create unique constraint on user_id + name to prevent duplicate category names per user
CREATE UNIQUE INDEX idx_categories_user_name ON categories(user_id, name);

-- RLS Policies
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own categories" ON categories
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own categories" ON categories
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own categories" ON categories
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories" ON categories
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger to auto-update updated_at
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default categories for new users
INSERT INTO categories (user_id, name, metadata) VALUES
  -- Will be populated by application logic when user signs up
  ('00000000-0000-0000-0000-000000000000', 'Income', '{"type": "income", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Groceries', '{"type": "expense", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Dining', '{"type": "expense", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Transportation', '{"type": "expense", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Utilities', '{"type": "expense", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Entertainment', '{"type": "expense", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Transfer', '{"type": "transfer", "default": true}'),
  ('00000000-0000-0000-0000-000000000000', 'Investment', '{"type": "investment", "default": true}');
