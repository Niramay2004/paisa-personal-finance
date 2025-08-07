import { supabase } from '@/integrations/supabase/client';

// ===============================================
// TYPES FOR FRESH PAISA SCHEMA
// ===============================================

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: 'asset' | 'liability';
  is_current: boolean;
  metadata: unknown;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  metadata: unknown;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id?: string;
  amount: number;
  timestamp: string;
  description?: string;
  metadata: unknown;
  created_at: string;
}

export interface Snapshot {
  id: string;
  user_id: string;
  account_id: string;
  balance: number;
  snapshot_date: string;
  created_at: string;
}

export interface Transfer {
  id: string;
  user_id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  timestamp: string;
  description?: string;
  metadata: unknown;
  created_at: string;
}

export interface Income {
  id: string;
  user_id: string;
  account_id: string;
  amount: number;
  timestamp: string;
  frequency?: 'one-off' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  description?: string;
  metadata: unknown;
  created_at: string;
}

// Analytics Types
export interface NetWorthSummary {
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
}

export interface LiquidCashSummary {
  liquid_assets: number;
  current_liabilities: number;
  liquid_cash: number;
}

export interface SpendingAnalysis {
  category_name: string;
  total_spent: number;
  transaction_count: number;
  avg_transaction: number;
}

export interface AccountPerformance {
  account_id: string;
  account_name: string;
  account_type: string;
  current_balance: number;
  previous_balance: number;
  absolute_change: number;
  percentage_change: number | null;
}

export interface DashboardData {
  netWorth: NetWorthSummary;
  liquidCash: LiquidCashSummary;
  accountPerformance: AccountPerformance[];
  monthlySpending: SpendingAnalysis[];
  netWorthHistory: Array<{ snapshot_date: string; net_worth: number }>;
}

// ===============================================
// FRESH PAISA SERVICE CLASS (NO AUTH VERSION)
// ===============================================

class FreshPaisaServiceNoAuth {
  
  // Mock user ID for testing without authentication
  private readonly MOCK_USER_ID = '11111111-1111-1111-1111-111111111111';
  
  // ===============================================
  // ACCOUNT MANAGEMENT
  // ===============================================
  
  async createAccount(name: string, type: 'asset' | 'liability', isCurrent: boolean = false, metadata: Record<string, unknown> = {}): Promise<Account> {
    const { data, error } = await supabase
      .from('accounts')
      .insert({
        user_id: this.MOCK_USER_ID,
        name,
        type,
        is_current: isCurrent,
        metadata: metadata as never
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getAccounts(): Promise<Account[]> {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  async updateAccount(accountId: string, updates: Partial<Pick<Account, 'name' | 'type' | 'is_current'>> & { metadata?: unknown }): Promise<Account> {
    const { data, error } = await supabase
      .from('accounts')
      .update(updates as never)
      .eq('id', accountId)
      .eq('user_id', this.MOCK_USER_ID)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteAccount(accountId: string): Promise<void> {
    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', accountId)
      .eq('user_id', this.MOCK_USER_ID);

    if (error) throw error;
  }

  // ===============================================
  // CATEGORY MANAGEMENT
  // ===============================================

  async createCategory(name: string, metadata: Record<string, unknown> = {}): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: this.MOCK_USER_ID,
        name,
        metadata: metadata as never
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  // ===============================================
  // SNAPSHOT MANAGEMENT
  // ===============================================

  async createSnapshot(accountId: string, balance: number, snapshotDate: string = new Date().toISOString().split('T')[0]): Promise<Snapshot> {
    const { data, error } = await supabase
      .from('snapshots')
      .insert({
        user_id: this.MOCK_USER_ID,
        account_id: accountId,
        balance,
        snapshot_date: snapshotDate
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async createMultipleSnapshots(snapshots: Array<{ accountId: string; balance: number }>, snapshotDate: string = new Date().toISOString().split('T')[0]): Promise<Snapshot[]> {
    const snapshotData = snapshots.map(s => ({
      user_id: this.MOCK_USER_ID,
      account_id: s.accountId,
      balance: s.balance,
      snapshot_date: snapshotDate
    }));

    const { data, error } = await supabase
      .from('snapshots')
      .insert(snapshotData)
      .select();

    if (error) throw error;
    return data || [];
  }

  async getSnapshots(accountId?: string, startDate?: string, endDate?: string): Promise<Snapshot[]> {
    let query = supabase
      .from('snapshots')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID);

    if (accountId) query = query.eq('account_id', accountId);
    if (startDate) query = query.gte('snapshot_date', startDate);
    if (endDate) query = query.lte('snapshot_date', endDate);

    const { data, error } = await query.order('snapshot_date', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // Wrapper functions for date-enabled snapshots
  async createSnapshotWithDate(params: { accountId: string; balance: number; date: string }): Promise<Snapshot> {
    return this.createSnapshot(params.accountId, params.balance, params.date);
  }

  async createMultipleSnapshotsWithDate(snapshots: Array<{ accountId: string; balance: number; date: string }>): Promise<Snapshot[]> {
    // Group snapshots by date to handle different dates efficiently
    const snapshotsByDate = new Map<string, Array<{ accountId: string; balance: number }>>();
    
    snapshots.forEach(snapshot => {
      const { date, ...rest } = snapshot;
      if (!snapshotsByDate.has(date)) {
        snapshotsByDate.set(date, []);
      }
      snapshotsByDate.get(date)!.push(rest);
    });

    // Create snapshots for each date
    const results: Snapshot[] = [];
    for (const [date, dateSnapshots] of snapshotsByDate) {
      const result = await this.createMultipleSnapshots(dateSnapshots, date);
      results.push(...result);
    }

    return results;
  }

  // ===============================================
  // TRANSACTION MANAGEMENT
  // ===============================================

  async createTransaction(
    accountId: string, 
    amount: number, 
    categoryId?: string, 
    description?: string, 
    timestamp: string = new Date().toISOString(),
    metadata: Record<string, unknown> = {}
  ): Promise<Transaction> {
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: this.MOCK_USER_ID,
        account_id: accountId,
        category_id: categoryId,
        amount,
        timestamp,
        description,
        metadata: metadata as never
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getTransactions(accountId?: string, startDate?: string, endDate?: string): Promise<Transaction[]> {
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID);

    if (accountId) query = query.eq('account_id', accountId);
    if (startDate) query = query.gte('timestamp', startDate);
    if (endDate) query = query.lte('timestamp', endDate);

    const { data, error } = await query.order('timestamp', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // ===============================================
  // TRANSFER MANAGEMENT
  // ===============================================

  async createTransfer(
    fromAccountId: string,
    toAccountId: string,
    amount: number,
    description?: string,
    timestamp: string = new Date().toISOString(),
    metadata: Record<string, unknown> = {}
  ): Promise<Transfer> {
    const { data, error } = await supabase
      .from('transfers')
      .insert({
        user_id: this.MOCK_USER_ID,
        from_account_id: fromAccountId,
        to_account_id: toAccountId,
        amount,
        timestamp,
        description,
        metadata: metadata as never
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ===============================================
  // INCOME MANAGEMENT
  // ===============================================

  async createIncome(
    accountId: string,
    amount: number,
    description?: string,
    timestamp: string = new Date().toISOString(),
    frequency: 'one-off' | 'daily' | 'weekly' | 'monthly' | 'yearly' = 'one-off',
    metadata: Record<string, unknown> = {}
  ): Promise<Income> {
    const { data, error } = await supabase
      .from('income')
      .insert({
        user_id: this.MOCK_USER_ID,
        account_id: accountId,
        amount,
        timestamp,
        frequency,
        description,
        metadata: metadata as never
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ===============================================
  // ANALYTICS
  // ===============================================

  async getNetWorth(): Promise<NetWorthSummary> {
    const { data, error } = await supabase
      .from('net_worth_current')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || { total_assets: 0, total_liabilities: 0, net_worth: 0 };
  }

  async getLiquidCash(): Promise<LiquidCashSummary> {
    const { data, error } = await supabase
      .from('liquid_cash_current')
      .select('*')
      .eq('user_id', this.MOCK_USER_ID)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || { liquid_assets: 0, current_liabilities: 0, liquid_cash: 0 };
  }

  async getNetWorthHistory(monthsBack: number = 12): Promise<Array<{ snapshot_date: string; net_worth: number }>> {
    const { data, error } = await supabase.rpc('get_net_worth_history', {
      target_user_id: this.MOCK_USER_ID,
      months_back: monthsBack
    });

    if (error) throw error;
    return data || [];
  }

  async getSpendingAnalysis(startDate?: string, endDate?: string): Promise<SpendingAnalysis[]> {
    const { data, error } = await supabase.rpc('get_spending_analysis', {
      target_user_id: this.MOCK_USER_ID,
      start_date: startDate,
      end_date: endDate
    });

    if (error) throw error;
    return data || [];
  }

  async getAccountPerformance(monthsBack: number = 3): Promise<AccountPerformance[]> {
    // Use net worth history as account performance for now
    const { data, error } = await supabase.rpc('get_net_worth_history', {
      target_user_id: this.MOCK_USER_ID,
      months_back: monthsBack
    });

    if (error) throw error;
    
    // Transform net worth history to account performance format
    const performanceData: AccountPerformance[] = data?.map((item: any, index: number) => {
      const previousValue = index > 0 ? data[index - 1]?.net_worth || 0 : item.net_worth;
      const absoluteChange = item.net_worth - previousValue;
      const percentageChange = previousValue !== 0 ? (absoluteChange / Math.abs(previousValue)) * 100 : null;
      
      return {
        account_id: `aggregate-${index}`,
        account_name: 'Net Worth',
        account_type: 'asset',
        current_balance: item.net_worth,
        previous_balance: previousValue,
        absolute_change: absoluteChange,
        percentage_change: percentageChange
      };
    }) || [];

    return performanceData;
  }

  async getDashboardData(): Promise<DashboardData> {
    const [netWorth, liquidCash, accountPerformance, monthlySpending, netWorthHistory] = await Promise.all([
      this.getNetWorth(),
      this.getLiquidCash(),
      this.getAccountPerformance(),
      this.getSpendingAnalysis(),
      this.getNetWorthHistory(6)
    ]);

    return {
      netWorth,
      liquidCash,
      accountPerformance,
      monthlySpending,
      netWorthHistory
    };
  }
}

export const freshPaisaService = new FreshPaisaServiceNoAuth();
