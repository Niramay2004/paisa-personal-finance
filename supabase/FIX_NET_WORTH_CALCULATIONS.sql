-- ===============================================
-- FIX NET WORTH AND LIQUID CASH CALCULATIONS
-- Run this in Supabase Dashboard SQL Editor
-- ===============================================

-- Fix net_worth_current view - liabilities should reduce net worth
CREATE OR REPLACE VIEW net_worth_current AS
SELECT 
  user_id,
  SUM(CASE WHEN account_type = 'asset' THEN balance ELSE 0 END) as total_assets,
  SUM(CASE WHEN account_type = 'liability' THEN ABS(balance) ELSE 0 END) as total_liabilities,
  SUM(CASE WHEN account_type = 'asset' THEN balance 
           WHEN account_type = 'liability' THEN -ABS(balance)
           ELSE 0 END) as net_worth
FROM latest_account_balances
GROUP BY user_id;

-- Fix liquid_cash_current view - current liabilities should reduce liquid cash
CREATE OR REPLACE VIEW liquid_cash_current AS
SELECT 
  user_id,
  SUM(CASE WHEN account_type = 'asset' AND is_current THEN balance ELSE 0 END) as liquid_assets,
  SUM(CASE WHEN account_type = 'liability' AND is_current THEN ABS(balance) ELSE 0 END) as current_liabilities,
  SUM(CASE WHEN account_type = 'asset' AND is_current THEN balance 
           WHEN account_type = 'liability' AND is_current THEN -ABS(balance)
           ELSE 0 END) as liquid_cash
FROM latest_account_balances
GROUP BY user_id;

-- Fix get_net_worth_history function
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
             WHEN a.type = 'liability' THEN -ABS(s.balance)
             ELSE 0 END) as net_worth
  FROM snapshots s
  JOIN accounts a ON s.account_id = a.id
  WHERE s.user_id = target_user_id
    AND s.snapshot_date >= CURRENT_DATE - INTERVAL '1 month' * months_back
  GROUP BY s.snapshot_date
  ORDER BY s.snapshot_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '🎉 Net Worth and Liquid Cash calculations fixed!';
  RAISE NOTICE '✅ Assets now add to net worth';
  RAISE NOTICE '✅ Liabilities now subtract from net worth';
  RAISE NOTICE '📊 Views and functions updated';
END $$;
