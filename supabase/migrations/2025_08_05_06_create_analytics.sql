-- ===============================================
-- FRESH PAISA SCHEMA: Analytical Views and Functions
-- Net worth, liquid cash, insights, and calculations
-- ===============================================

-- View: Latest account balances from most recent snapshots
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

-- View: Net worth calculation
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

-- View: Liquid cash calculation (current assets - current liabilities)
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

-- Function: Get net worth history for a user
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

-- Function: Get spending analysis for a time period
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
    AND t.amount < 0  -- Only expenses (negative amounts)
    AND DATE(t.timestamp) BETWEEN start_date AND end_date
  GROUP BY c.name
  ORDER BY total_spent DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get account performance (gain/loss over time)
CREATE OR REPLACE FUNCTION get_account_performance(
  target_user_id UUID,
  months_back INTEGER DEFAULT 3
)
RETURNS TABLE (
  account_id UUID,
  account_name TEXT,
  account_type TEXT,
  current_balance NUMERIC,
  previous_balance NUMERIC,
  absolute_change NUMERIC,
  percentage_change NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH current_balances AS (
    SELECT s.account_id, s.balance as current_balance
    FROM snapshots s
    WHERE s.user_id = target_user_id
      AND s.snapshot_date = (
        SELECT MAX(snapshot_date) 
        FROM snapshots 
        WHERE user_id = target_user_id AND account_id = s.account_id
      )
  ),
  previous_balances AS (
    SELECT s.account_id, s.balance as previous_balance
    FROM snapshots s
    WHERE s.user_id = target_user_id
      AND s.snapshot_date = (
        SELECT MAX(snapshot_date) 
        FROM snapshots 
        WHERE user_id = target_user_id 
          AND account_id = s.account_id
          AND snapshot_date <= CURRENT_DATE - INTERVAL '1 month' * months_back
      )
  )
  SELECT 
    a.id as account_id,
    a.name as account_name,
    a.type as account_type,
    COALESCE(cb.current_balance, 0) as current_balance,
    COALESCE(pb.previous_balance, 0) as previous_balance,
    COALESCE(cb.current_balance, 0) - COALESCE(pb.previous_balance, 0) as absolute_change,
    CASE 
      WHEN COALESCE(pb.previous_balance, 0) = 0 THEN NULL
      ELSE ((COALESCE(cb.current_balance, 0) - COALESCE(pb.previous_balance, 0)) / ABS(pb.previous_balance)) * 100
    END as percentage_change
  FROM accounts a
  LEFT JOIN current_balances cb ON a.id = cb.account_id
  LEFT JOIN previous_balances pb ON a.id = pb.account_id
  WHERE a.user_id = target_user_id
  ORDER BY ABS(COALESCE(cb.current_balance, 0) - COALESCE(pb.previous_balance, 0)) DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get monthly income summary
CREATE OR REPLACE FUNCTION get_monthly_income_summary(
  target_user_id UUID,
  target_month DATE DEFAULT DATE_TRUNC('month', CURRENT_DATE)
)
RETURNS TABLE (
  month_date DATE,
  total_income NUMERIC,
  recurring_income NUMERIC,
  one_off_income NUMERIC,
  income_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    target_month as month_date,
    SUM(i.amount) as total_income,
    SUM(CASE WHEN i.frequency != 'one-off' THEN i.amount ELSE 0 END) as recurring_income,
    SUM(CASE WHEN i.frequency = 'one-off' THEN i.amount ELSE 0 END) as one_off_income,
    COUNT(i.id) as income_count
  FROM income i
  WHERE i.user_id = target_user_id
    AND DATE_TRUNC('month', i.timestamp) = target_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
