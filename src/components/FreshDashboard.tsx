import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, ComposedChart } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, PiggyBank, CreditCard, Plus, Building2, ArrowRightLeft, Coins, Edit } from 'lucide-react';
import { freshPaisaService, type Account, type Snapshot, type Transfer, type Income } from '@/services/fresh-paisa-no-auth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

interface DashboardData {
  accounts: Account[];
  netWorth: number;
  liquidCash: number;
  totalAssets: number;
  totalLiabilities: number;
  accountBreakdown: Array<{ name: string; balance: number; type: string; isInvestment?: boolean }>;
}

export function FreshDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showAddSnapshot, setShowAddSnapshot] = useState(false);
  const [showEditAccount, setShowEditAccount] = useState(false);
  const [accountForm, setAccountForm] = useState({
    name: '',
    type: 'asset' as 'asset' | 'liability',
    is_current: false,
    is_investment: false
  });
  const [editAccountForm, setEditAccountForm] = useState({
    id: '',
    name: '',
    type: 'asset' as 'asset' | 'liability',
    is_current: false,
    is_investment: false
  });
  const [snapshotDate, setSnapshotDate] = useState(new Date().toISOString().split('T')[0]); // Today's date
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [individualSnapshot, setIndividualSnapshot] = useState({ balance: '' });
  const [multipleBalances, setMultipleBalances] = useState<Record<string, string>>({});
  const [updateMode, setUpdateMode] = useState<'single' | 'multiple'>('single');
  const [showAddTransfer, setShowAddTransfer] = useState(false);
  const [showAddIncome, setShowAddIncome] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [transferMode, setTransferMode] = useState<'single' | 'multiple'>('single');
  const [multipleTransfers, setMultipleTransfers] = useState<Record<string, string>>({});
  const [transferDescription, setTransferDescription] = useState('');
  const [incomeForm, setIncomeForm] = useState({
    accountId: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    frequency: 'one-off' as 'one-off' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  });
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [investmentTimeRange, setInvestmentTimeRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [analyticsData, setAnalyticsData] = useState<{
    netWorthChange: { amount: number; percentage: number; period: string };
    liquidCashChange: { amount: number; percentage: number; period: string };
    investmentPL: { amount: number; percentage: number; period: string };
    netWorthHistory: Array<{ date: string; value: number }>;
    liquidCashHistory: Array<{ date: string; value: number }>;
  } | null>(null);
  const [investmentAnalytics, setInvestmentAnalytics] = useState<{
    currentValue: number;
    plAmount: number;
    plPercentage: number;
    valueHistory: Array<{ date: string; value: number; plPercent: number }>;
    period: string;
    debugInfo: {
      historicalValue: number;
      adjustedHistoricalValue: number;
      netCashFlows: number;
      totalTransfersIn: number;
      totalTransfersOut: number;
      totalIncomeIn: number;
      investmentBase: number;
      lookbackDate: string;
    };
  } | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading dashboard data...');

      // Get accounts and latest balances
      const [accounts, dashboardData] = await Promise.all([
        freshPaisaService.getAccounts(),
        freshPaisaService.getDashboardData()
      ]);

      console.log('✅ Service data loaded:', { accounts, dashboardData });

      // Get latest balances for account breakdown
      console.log('🔧 Fetching latest account balances...');
      const { data: latestBalances, error: balancesError } = await supabase
        .from('latest_account_balances')
        .select('*')
        .eq('user_id', '11111111-1111-1111-1111-111111111111');

      console.log('Latest balances result:', { latestBalances, balancesError });

      // Create account breakdown with actual balances (only show accounts with snapshots)
      const accountBreakdown = accounts
        .map(account => {
          const balanceInfo = latestBalances?.find(b => b.account_id === account.id);
          const isInvestment = account.metadata && 
            typeof account.metadata === 'object' && 
            (account.metadata as any).is_investment === true;
          return {
            name: account.name,
            balance: balanceInfo?.balance || 0,
            type: account.type,
            hasSnapshot: !!balanceInfo,
            isInvestment
          };
        })
        .filter(account => account.hasSnapshot); // Only show accounts that have snapshot data

      console.log('Account breakdown (with snapshots only):', accountBreakdown);

      setDashboardData({
        accounts,
        netWorth: dashboardData.netWorth.net_worth,
        liquidCash: dashboardData.liquidCash.liquid_cash,
        totalAssets: dashboardData.netWorth.total_assets,
        totalLiabilities: dashboardData.netWorth.total_liabilities,
        accountBreakdown
      });
        
      console.log('✅ Dashboard data loaded successfully');
    } catch (error) {
      console.error('❌ Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAccount = async () => {
    try {
      console.log('🚀 Creating account:', accountForm);

      // Create account with investment flag in metadata
      const metadata = { is_investment: accountForm.is_investment };
      
      await freshPaisaService.createAccount(
        accountForm.name,
        accountForm.type,
        accountForm.is_current,
        metadata
      );

      console.log('✅ Account created successfully!');
      toast.success('Account created successfully!');
      setShowAddAccount(false);
      setAccountForm({ name: '', type: 'asset', is_current: false, is_investment: false });
      loadDashboardData();
    } catch (error) {
      console.error('Error adding account:', error);
      toast.error('Failed to add account');
    }
  };

  const handleEditAccount = async () => {
    try {
      console.log('🚀 Updating account:', editAccountForm);

      // Update account with investment flag in metadata
      const metadata = { is_investment: editAccountForm.is_investment };
      
      await freshPaisaService.updateAccount(editAccountForm.id, {
        name: editAccountForm.name,
        type: editAccountForm.type,
        is_current: editAccountForm.is_current,
        metadata
      });

      console.log('✅ Account updated successfully!');
      toast.success('Account updated successfully!');
      setShowEditAccount(false);
      setEditAccountForm({ id: '', name: '', type: 'asset', is_current: false, is_investment: false });
      loadDashboardData();
    } catch (error) {
      console.error('Error updating account:', error);
      toast.error('Failed to update account');
    }
  };

  const openEditAccountDialog = (account: Account) => {
    const isInvestment = account.metadata && 
      typeof account.metadata === 'object' && 
      (account.metadata as any).is_investment === true;
    
    setEditAccountForm({
      id: account.id,
      name: account.name,
      type: account.type,
      is_current: account.is_current,
      is_investment: isInvestment
    });
    setShowEditAccount(true);
  };

  const handleIndividualUpdate = async () => {
    try {
      if (!selectedAccount || !individualSnapshot.balance) {
        toast.error('Please select an account and enter a balance');
        return;
      }

      await freshPaisaService.createSnapshot(selectedAccount.id, parseFloat(individualSnapshot.balance), snapshotDate);

      toast.success(`${selectedAccount.name} balance updated for ${snapshotDate}!`);
      setShowAddSnapshot(false);
      setSelectedAccount(null);
      setIndividualSnapshot({ balance: '' });
      setSnapshotDate(new Date().toISOString().split('T')[0]); // Reset to today
      setUpdateMode('single');
      loadDashboardData();
    } catch (error) {
      console.error('Error updating individual account:', error);
      toast.error('Failed to update account balance');
    }
  };

  const handleMultipleUpdate = async () => {
    try {
      const snapshots = Object.entries(multipleBalances)
        .filter(([_, balance]) => balance !== '' && parseFloat(balance) !== 0)
        .map(([accountId, balance]) => ({
          accountId,
          balance: parseFloat(balance)
        }));

      if (snapshots.length === 0) {
        toast.error('Please enter at least one balance');
        return;
      }

      await freshPaisaService.createMultipleSnapshots(snapshots, snapshotDate);

      toast.success(`${snapshots.length} account balances updated for ${snapshotDate}!`);
      setShowAddSnapshot(false);
      setMultipleBalances({});
      setSnapshotDate(new Date().toISOString().split('T')[0]); // Reset to today
      setUpdateMode('single');
      loadDashboardData();
    } catch (error) {
      console.error('Error updating multiple accounts:', error);
      toast.error('Failed to update account balances');
    }
  };

  const handleAddTransfer = async () => {
    try {
      if (!transferForm.fromAccountId || !transferForm.toAccountId || !transferForm.amount) {
        toast.error('Please fill in all transfer details');
        return;
      }

      if (transferForm.fromAccountId === transferForm.toAccountId) {
        toast.error('Source and destination accounts must be different');
        return;
      }

      // Create the transfer
      await freshPaisaService.createTransfer(
        transferForm.fromAccountId,
        transferForm.toAccountId,
        parseFloat(transferForm.amount),
        transferForm.description,
        new Date(transferForm.date).toISOString()
      );

      toast.success('Transfer recorded successfully!');
      setShowAddTransfer(false);
      setTransferForm({
        fromAccountId: '',
        toAccountId: '',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0]
      });
      setTransferMode('single');
      loadDashboardData();
    } catch (error) {
      console.error('Error adding transfer:', error);
      toast.error('Failed to record transfer');
    }
  };

  const handleMultipleTransfers = async () => {
    try {
      if (!transferForm.fromAccountId) {
        toast.error('Please select a source account');
        return;
      }

      const transfers = Object.entries(multipleTransfers)
        .filter(([_, amount]) => amount !== '' && parseFloat(amount) > 0)
        .map(([toAccountId, amount]) => ({
          toAccountId,
          amount: parseFloat(amount)
        }));

      if (transfers.length === 0) {
        toast.error('Please enter at least one transfer amount');
        return;
      }

      // Check that source account is different from all destination accounts
      const invalidTransfers = transfers.filter(t => t.toAccountId === transferForm.fromAccountId);
      if (invalidTransfers.length > 0) {
        toast.error('Source account cannot be the same as destination accounts');
        return;
      }

      // Create all transfers
      const transferPromises = transfers.map(transfer =>
        freshPaisaService.createTransfer(
          transferForm.fromAccountId,
          transfer.toAccountId,
          transfer.amount,
          transferDescription || `Multi-transfer to ${dashboardData?.accounts.find(a => a.id === transfer.toAccountId)?.name}`,
          new Date(transferForm.date).toISOString()
        )
      );

      await Promise.all(transferPromises);

      toast.success(`${transfers.length} transfers recorded successfully!`);
      setShowAddTransfer(false);
      setTransferForm({
        fromAccountId: '',
        toAccountId: '',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0]
      });
      setMultipleTransfers({});
      setTransferDescription('');
      setTransferMode('single');
      loadDashboardData();
    } catch (error) {
      console.error('Error adding multiple transfers:', error);
      toast.error('Failed to record transfers');
    }
  };

  const handleAddIncome = async () => {
    try {
      if (!incomeForm.accountId || !incomeForm.amount) {
        toast.error('Please select an account and enter an amount');
        return;
      }

      // Create the income
      await freshPaisaService.createIncome(
        incomeForm.accountId,
        parseFloat(incomeForm.amount),
        incomeForm.description,
        new Date(incomeForm.date).toISOString(),
        incomeForm.frequency
      );

      toast.success('Income recorded successfully!');
      setShowAddIncome(false);
      setIncomeForm({
        accountId: '',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        frequency: 'one-off'
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error adding income:', error);
      toast.error('Failed to record income');
    }
  };

  const loadAnalyticsData = async () => {
    try {
      const daysBack = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 365;
      const lookbackDate = new Date();
      lookbackDate.setDate(lookbackDate.getDate() - daysBack);
      
      console.log('📊 Analytics Debug:', {
        timeRange,
        daysBack,
        lookbackDate: lookbackDate.toISOString().split('T')[0],
        currentDate: new Date().toISOString().split('T')[0]
      });

      // Get current values (these are already available from dashboardData)
      const currentNetWorth = dashboardData?.netWorth || 0;
      const currentLiquidCash = dashboardData?.liquidCash || 0;

      // Get historical values from the lookback date
      // Find the closest snapshot date on or before the lookback date for each account
      const { data: allAccounts } = await supabase
        .from('accounts')
        .select('id, name, type, is_current, metadata')
        .eq('user_id', '11111111-1111-1111-1111-111111111111');

      let historicalNetWorth = 0;
      let historicalLiquidCash = 0;

      if (allAccounts) {
        for (const account of allAccounts) {
          // Get the balance closest to (but on or before) the lookback date
          const { data: historicalSnapshot } = await supabase
            .from('snapshots')
            .select('balance, snapshot_date')
            .eq('user_id', '11111111-1111-1111-1111-111111111111')
            .eq('account_id', account.id)
            .lte('snapshot_date', lookbackDate.toISOString().split('T')[0])
            .order('snapshot_date', { ascending: false })
            .limit(1);

          const historicalBalance = historicalSnapshot?.[0]?.balance || 0;

          // Calculate historical net worth and liquid cash
          if (account.type === 'asset') {
            historicalNetWorth += historicalBalance;
            if (account.is_current) {
              historicalLiquidCash += historicalBalance;
            }
          } else if (account.type === 'liability') {
            historicalNetWorth -= Math.abs(historicalBalance);
            if (account.is_current) {
              historicalLiquidCash -= Math.abs(historicalBalance);
            }
          }

          console.log(`📊 Account ${account.name}:`, {
            currentBalance: 'from dashboardData',
            historicalBalance,
            historicalSnapshotDate: historicalSnapshot?.[0]?.snapshot_date,
            lookbackTarget: lookbackDate.toISOString().split('T')[0]
          });
        }
      }

      // Get chart data for the period
      const { data: chartSnapshots } = await supabase
        .from('snapshots')
        .select(`
          snapshot_date,
          balance,
          account_id,
          accounts!inner(name, type, is_current, metadata)
        `)
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .gte('snapshot_date', lookbackDate.toISOString().split('T')[0])
        .order('snapshot_date');

      // Calculate daily metrics for chart
      const dailyMetrics = new Map<string, { netWorth: number; liquidCash: number }>();
      
      chartSnapshots?.forEach(snapshot => {
        const date = snapshot.snapshot_date;
        if (!dailyMetrics.has(date)) {
          dailyMetrics.set(date, { netWorth: 0, liquidCash: 0 });
        }
        
        const metrics = dailyMetrics.get(date)!;
        const account = snapshot.accounts;
        
        if (account.type === 'asset') {
          metrics.netWorth += snapshot.balance;
          if (account.is_current) {
            metrics.liquidCash += snapshot.balance;
          }
        } else if (account.type === 'liability') {
          metrics.netWorth -= Math.abs(snapshot.balance);
          if (account.is_current) {
            metrics.liquidCash -= Math.abs(snapshot.balance);
          }
        }
      });

      // Convert to arrays for charts
      const netWorthHistory = Array.from(dailyMetrics.entries())
        .map(([date, metrics]) => ({ date, value: metrics.netWorth }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const liquidCashHistory = Array.from(dailyMetrics.entries())
        .map(([date, metrics]) => ({ date, value: metrics.liquidCash }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Calculate changes: current vs historical
      const netWorthChange = {
        amount: currentNetWorth - historicalNetWorth,
        percentage: historicalNetWorth !== 0 ? ((currentNetWorth - historicalNetWorth) / Math.abs(historicalNetWorth)) * 100 : 0,
        period: timeRange
      };

      const liquidCashChange = {
        amount: currentLiquidCash - historicalLiquidCash,
        percentage: historicalLiquidCash !== 0 ? ((currentLiquidCash - historicalLiquidCash) / Math.abs(historicalLiquidCash)) * 100 : 0,
        period: timeRange
      };

      console.log('📊 Analytics Results:', {
        currentNetWorth,
        historicalNetWorth,
        netWorthChange,
        currentLiquidCash,
        historicalLiquidCash,
        liquidCashChange
      });

      // Simple investment P&L for the main metrics (calculated separately in detail for investment section)
      const investmentPL = { amount: 0, percentage: 0, period: timeRange };

      setAnalyticsData({
        netWorthChange,
        liquidCashChange,
        investmentPL,
        netWorthHistory,
        liquidCashHistory
      });

    } catch (error) {
      console.error('Error loading analytics data:', error);
    }
  };

  const loadInvestmentAnalytics = async () => {
    try {
      const daysBack = investmentTimeRange === '7d' ? 7 : investmentTimeRange === '30d' ? 30 : investmentTimeRange === '90d' ? 90 : null;
      let lookbackDate: Date;
      
      if (daysBack) {
        lookbackDate = new Date();
        lookbackDate.setDate(lookbackDate.getDate() - daysBack);
      } else {
        // For 'all' time, get the earliest possible date
        lookbackDate = new Date('2020-01-01');
      }

      console.log('🔍 Investment Analytics Debug - Time Range:', {
        investmentTimeRange,
        daysBack,
        lookbackDate: lookbackDate.toISOString().split('T')[0],
        currentDate: new Date().toISOString().split('T')[0]
      });

      // Get investment accounts
      const { data: investmentAccounts } = await supabase
        .from('accounts')
        .select('id, name, metadata')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .eq('type', 'asset');

      const filteredInvestmentAccounts = investmentAccounts?.filter(account => 
        account.metadata && 
        typeof account.metadata === 'object' && 
        (account.metadata as any).is_investment === true
      ) || [];

      if (filteredInvestmentAccounts.length === 0) {
        console.log('🔍 No investment accounts found');
        setInvestmentAnalytics(null);
        return;
      }

      console.log('🔍 Found investment accounts:', filteredInvestmentAccounts.map(acc => acc.name));

      // Get current values and historical values for P&L calculation
      let totalCurrentValue = 0;
      let totalHistoricalValue = 0;
      let earliestSnapshotDate: string | null = null;
      let actualHistoricalDate: string | null = null; // The actual date we're using for historical comparison

      // Find the earliest available snapshot across all investment accounts
      const { data: earliestSnapshots } = await supabase
        .from('snapshots')
        .select('snapshot_date')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .in('account_id', filteredInvestmentAccounts.map(acc => acc.id))
        .order('snapshot_date', { ascending: true })
        .limit(1);

      if (earliestSnapshots && earliestSnapshots.length > 0) {
        earliestSnapshotDate = earliestSnapshots[0].snapshot_date;
      }

      // For each investment account, get current and historical balances
      for (const account of filteredInvestmentAccounts) {
        // Get current balance
        const { data: currentBalance } = await supabase
          .from('latest_account_balances')
          .select('balance')
          .eq('user_id', '11111111-1111-1111-1111-111111111111')
          .eq('account_id', account.id)
          .limit(1);

        let historicalBalance = 0;
        let historicalSnapshotDate: string | null = null;

        // Get historical balance based on the time range
        if (earliestSnapshotDate && new Date(earliestSnapshotDate) > lookbackDate) {
          // If the earliest snapshot is after our target lookback date,
          // use the earliest snapshot as the starting point
          const { data: earliestSnapshot } = await supabase
            .from('snapshots')
            .select('balance, snapshot_date')
            .eq('user_id', '11111111-1111-1111-1111-111111111111')
            .eq('account_id', account.id)
            .order('snapshot_date', { ascending: true })
            .limit(1);
          
          historicalBalance = earliestSnapshot?.[0]?.balance || 0;
          historicalSnapshotDate = earliestSnapshot?.[0]?.snapshot_date || null;
        } else {
          // Normal case: get the last snapshot on or before the lookback date
          const { data: historicalSnapshot } = await supabase
            .from('snapshots')
            .select('balance, snapshot_date')
            .eq('user_id', '11111111-1111-1111-1111-111111111111')
            .eq('account_id', account.id)
            .lte('snapshot_date', lookbackDate.toISOString().split('T')[0])
            .order('snapshot_date', { ascending: false })
            .limit(1);
          
          historicalBalance = historicalSnapshot?.[0]?.balance || 0;
          historicalSnapshotDate = historicalSnapshot?.[0]?.snapshot_date || null;
        }

        const currentBalance_value = currentBalance?.[0]?.balance || 0;

        // Track the actual historical date we're using (latest among all accounts)
        if (historicalSnapshotDate && (!actualHistoricalDate || historicalSnapshotDate > actualHistoricalDate)) {
          actualHistoricalDate = historicalSnapshotDate;
        }

        totalCurrentValue += currentBalance_value;
        totalHistoricalValue += historicalBalance;

        console.log(`📊 Investment Account ${account.name}:`, {
          currentBalance: currentBalance_value,
          historicalBalance,
          historicalSnapshotDate,
          targetLookbackDate: lookbackDate.toISOString().split('T')[0],
          earliestSnapshotDate,
          usingEarliestSnapshot: earliestSnapshotDate && new Date(earliestSnapshotDate) > lookbackDate
        });
      }

      // Use the actual historical date we found, or fall back to the target lookback date
      const comparisonStartDate = actualHistoricalDate || lookbackDate.toISOString().split('T')[0];
      
      console.log(`🔍 Using comparison start date: ${comparisonStartDate} (target was: ${lookbackDate.toISOString().split('T')[0]})`);

      // Get cash flows that happened AFTER the historical snapshot date
      // IMPORTANT: Only count transfers that happened AFTER the historical snapshot date
      // because the snapshot balance already includes all activity up to and including that date
      const dayAfterHistoricalDate = new Date(comparisonStartDate);
      dayAfterHistoricalDate.setDate(dayAfterHistoricalDate.getDate() + 1);
      const transferStartDateISO = dayAfterHistoricalDate.toISOString().split('T')[0] + 'T00:00:00.000Z';
      const currentDateISO = new Date().toISOString();

      console.log(`🔍 Transfer calculation: Only counting transfers AFTER ${comparisonStartDate} (from ${dayAfterHistoricalDate.toISOString().split('T')[0]} onward)`);

      const { data: transfersIn } = await supabase
        .from('transfers')
        .select('amount, timestamp')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .in('to_account_id', filteredInvestmentAccounts.map(acc => acc.id))
        .gte('timestamp', transferStartDateISO)
        .lte('timestamp', currentDateISO);

      const { data: transfersOut } = await supabase
        .from('transfers')
        .select('amount, timestamp')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .in('from_account_id', filteredInvestmentAccounts.map(acc => acc.id))
        .gte('timestamp', transferStartDateISO)
        .lte('timestamp', currentDateISO);

      const { data: incomeToInvestments } = await supabase
        .from('income')
        .select('amount, timestamp')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .in('account_id', filteredInvestmentAccounts.map(acc => acc.id))
        .gte('timestamp', transferStartDateISO)
        .lte('timestamp', currentDateISO);

      const totalTransfersIn = transfersIn?.reduce((sum, t) => sum + t.amount, 0) || 0;
      const totalTransfersOut = transfersOut?.reduce((sum, t) => sum + t.amount, 0) || 0;
      const totalIncomeIn = incomeToInvestments?.reduce((sum, i) => sum + i.amount, 0) || 0;
      const netCashFlows = totalTransfersIn + totalIncomeIn - totalTransfersOut;

      console.log('🔍 Transfer Debug Details:', {
        comparisonStartDate,
        dayAfterHistoricalDate: dayAfterHistoricalDate.toISOString().split('T')[0],
        transferStartDateISO,
        transfersInFound: transfersIn?.map(t => ({ amount: t.amount, timestamp: t.timestamp })) || [],
        transfersOutFound: transfersOut?.map(t => ({ amount: t.amount, timestamp: t.timestamp })) || [],
        incomeFound: incomeToInvestments?.map(i => ({ amount: i.amount, timestamp: i.timestamp })) || [],
        totalTransfersIn,
        totalTransfersOut,
        totalIncomeIn,
        netCashFlows
      });

      // CORRECTED P&L Calculation:
      // P&L should only reflect investment performance, not the effect of transfers
      // Formula: P&L = Current Value - (Historical Value + Net Transfers)
      // This gives us pure investment gains/losses
      const plAmount = totalCurrentValue - (totalHistoricalValue + netCashFlows);
      
      // For percentage calculation, use the capital that was actually at risk for investment gains
      // This is Historical Value + Net Transfers (the total capital invested)
      const totalCapitalInvested = totalHistoricalValue + netCashFlows;
      const plPercentage = totalCapitalInvested > 0 ? (plAmount / totalCapitalInvested) * 100 : 0;
      
      // Investment base for percentage is the total capital invested
      const investmentBase = totalCapitalInvested;

      // Get chart data for the period - use the actual comparison start date
      const { data: chartSnapshots } = await supabase
        .from('snapshots')
        .select('snapshot_date, balance, account_id')
        .eq('user_id', '11111111-1111-1111-1111-111111111111')
        .in('account_id', filteredInvestmentAccounts.map(acc => acc.id))
        .gte('snapshot_date', comparisonStartDate)
        .order('snapshot_date');

      // Calculate daily investment values for chart
      const dailyValues = new Map<string, number>();
      chartSnapshots?.forEach(snapshot => {
        const date = snapshot.snapshot_date;
        if (!dailyValues.has(date)) {
          dailyValues.set(date, 0);
        }
        dailyValues.set(date, dailyValues.get(date)! + snapshot.balance);
      });

      // Create chart data with running P&L percentages
      const valueHistory = Array.from(dailyValues.entries())
        .map(([date, value]) => {
          // For chart purposes, calculate P&L as performance vs historical starting value
          const plPercent = totalHistoricalValue > 0 ? ((value - totalHistoricalValue) / totalHistoricalValue) * 100 : 0;
          return {
            date,
            value,
            plPercent
          };
        })
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      console.log('📊 Investment P&L Calculation:', {
        timeRange: investmentTimeRange,
        period: `${comparisonStartDate} to ${new Date().toISOString().split('T')[0]}`,
        originalLookbackDate: lookbackDate.toISOString().split('T')[0],
        actualHistoricalDate: comparisonStartDate,
        earliestSnapshotDate,
        originalHistoricalValue: totalHistoricalValue,
        totalCurrentValue,
        totalTransfersIn,
        totalTransfersOut,
        totalIncomeIn,
        netCashFlows,
        totalCapitalInvested,
        investmentBase,
        plAmount,
        plPercentage: plPercentage.toFixed(2) + '%',
        calculationBreakdown: {
          formula: 'P&L = Current Value - (Historical Value + Net Transfers) = Investment Performance Only',
          currentValue: totalCurrentValue,
          minusHistoricalValue: -totalHistoricalValue,
          minusNetTransfers: -netCashFlows,
          result: plAmount,
          percentageBase: investmentBase
        }
      });

      // Additional debugging: Show what the P&L should be
      const expectedValueWithoutGains = totalHistoricalValue + netCashFlows;
      console.log('📊 Investment Performance Analysis:', {
        startingValue: totalHistoricalValue,
        capitalAdded: netCashFlows,
        expectedValueWithoutGains,
        actualCurrentValue: totalCurrentValue,
        pureInvestmentPerformance: plAmount,
        performancePercentage: plPercentage.toFixed(2) + '%',
        investmentBase: totalCapitalInvested
      });

      setInvestmentAnalytics({
        currentValue: totalCurrentValue,
        plAmount,
        plPercentage,
        valueHistory,
        period: investmentTimeRange,
        debugInfo: {
          historicalValue: totalHistoricalValue,
          adjustedHistoricalValue: totalCapitalInvested, // Now shows total capital invested
          netCashFlows,
          totalTransfersIn,
          totalTransfersOut,
          totalIncomeIn,
          investmentBase: totalCapitalInvested,
          lookbackDate: comparisonStartDate
        }
      });

    } catch (error) {
      console.error('Error loading investment analytics:', error);
      setInvestmentAnalytics(null);
    }
  };

  useEffect(() => {
    if (dashboardData) {
      loadAnalyticsData();
      loadInvestmentAnalytics();
    }
  }, [dashboardData, timeRange, investmentTimeRange]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(amount);
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage >= 0 ? '+' : ''}${percentage.toFixed(2)}%`;
  };

  const getTimeRangeLabel = (range: string) => {
    switch (range) {
      case '7d': return '7 days';
      case '30d': return '30 days';
      case '90d': return '90 days';
      case '1y': return '1 year';
      default: return range;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Fresh Paisa Dashboard</h1>
          <div className="flex items-center gap-2 mt-2">
            <Label className="text-sm">Time Range:</Label>
            <Select value={timeRange} onValueChange={(value: '7d' | '30d' | '90d' | '1y') => setTimeRange(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">7 Days</SelectItem>
                <SelectItem value="30d">30 Days</SelectItem>
                <SelectItem value="90d">90 Days</SelectItem>
                <SelectItem value="1y">1 Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={showAddAccount} onOpenChange={setShowAddAccount}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Building2 className="w-4 h-4 mr-2" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Account</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="account-name">Account Name</Label>
                  <Input
                    id="account-name"
                    placeholder="e.g., TD Checking, Questrade TFSA"
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="account-type">Account Type</Label>
                  <Select value={accountForm.type} onValueChange={(value: 'asset' | 'liability') => setAccountForm({ ...accountForm, type: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asset">Asset (money you have)</SelectItem>
                      <SelectItem value="liability">Liability (money you owe)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="is-current"
                    type="checkbox"
                    checked={accountForm.is_current}
                    onChange={(e) => setAccountForm({ ...accountForm, is_current: e.target.checked })}
                  />
                  <Label htmlFor="is-current">Current/Liquid (easily accessible)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="is-investment"
                    type="checkbox"
                    checked={accountForm.is_investment}
                    onChange={(e) => setAccountForm({ ...accountForm, is_investment: e.target.checked })}
                  />
                  <Label htmlFor="is-investment">Investment Account (for P&L tracking)</Label>
                </div>
                <Button onClick={handleAddAccount} className="w-full">
                  Create Account
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showEditAccount} onOpenChange={setShowEditAccount}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Account</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-account-name">Account Name</Label>
                  <Input
                    id="edit-account-name"
                    placeholder="e.g., TD Checking, Questrade TFSA"
                    value={editAccountForm.name}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-account-type">Account Type</Label>
                  <Select value={editAccountForm.type} onValueChange={(value: 'asset' | 'liability') => setEditAccountForm({ ...editAccountForm, type: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asset">Asset (money you have)</SelectItem>
                      <SelectItem value="liability">Liability (money you owe)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="edit-is-current"
                    type="checkbox"
                    checked={editAccountForm.is_current}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, is_current: e.target.checked })}
                  />
                  <Label htmlFor="edit-is-current">Current/Liquid (easily accessible)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="edit-is-investment"
                    type="checkbox"
                    checked={editAccountForm.is_investment}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, is_investment: e.target.checked })}
                  />
                  <Label htmlFor="edit-is-investment">Investment Account (for P&L tracking)</Label>
                </div>
                <Button onClick={handleEditAccount} className="w-full">
                  Update Account
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showAddSnapshot} onOpenChange={setShowAddSnapshot}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Update Balance
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Update Account Balance(s)</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="snapshot-date">Date</Label>
                  <Input
                    id="snapshot-date"
                    type="date"
                    value={snapshotDate}
                    onChange={(e) => setSnapshotDate(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label>Update Mode</Label>
                  <div className="flex space-x-4 mt-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="single-mode"
                        name="update-mode"
                        checked={updateMode === 'single'}
                        onChange={() => setUpdateMode('single')}
                      />
                      <Label htmlFor="single-mode">Single Account</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="multiple-mode"
                        name="update-mode"
                        checked={updateMode === 'multiple'}
                        onChange={() => setUpdateMode('multiple')}
                      />
                      <Label htmlFor="multiple-mode">Multiple Accounts</Label>
                    </div>
                  </div>
                </div>

                {updateMode === 'single' ? (
                  <>
                    <div>
                      <Label htmlFor="select-account">Select Account</Label>
                      <Select 
                        value={selectedAccount?.id || ''} 
                        onValueChange={(value) => {
                          const account = dashboardData?.accounts.find(a => a.id === value);
                          setSelectedAccount(account || null);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Choose an account to update" />
                        </SelectTrigger>
                        <SelectContent>
                          {dashboardData?.accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name} ({account.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="balance-amount">Balance Amount</Label>
                      <Input
                        id="balance-amount"
                        type="number"
                        step="0.01"
                        placeholder="Enter balance for this date"
                        value={individualSnapshot.balance}
                        onChange={(e) => setIndividualSnapshot({ ...individualSnapshot, balance: e.target.value })}
                      />
                    </div>
                    <Button 
                      onClick={handleIndividualUpdate} 
                      className="w-full" 
                      disabled={!selectedAccount || !individualSnapshot.balance}
                    >
                      Update {selectedAccount?.name || 'Account'} for {snapshotDate}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="max-h-64 overflow-y-auto space-y-3">
                      {dashboardData?.accounts.map((account) => (
                        <div key={account.id}>
                          <Label htmlFor={`multiple-${account.id}`}>
                            {account.name} ({account.type})
                          </Label>
                          <Input
                            id={`multiple-${account.id}`}
                            type="number"
                            step="0.01"
                            placeholder="Enter balance (leave empty to skip)"
                            value={multipleBalances[account.id] || ''}
                            onChange={(e) => setMultipleBalances({ 
                              ...multipleBalances, 
                              [account.id]: e.target.value 
                            })}
                          />
                        </div>
                      ))}
                    </div>
                    <Button 
                      onClick={handleMultipleUpdate} 
                      className="w-full"
                    >
                      Update All Balances for {snapshotDate}
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showAddTransfer} onOpenChange={setShowAddTransfer}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ArrowRightLeft className="w-4 h-4 mr-2" />
                Transfer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Record Transfer(s)</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="transfer-date">Date</Label>
                  <Input
                    id="transfer-date"
                    type="date"
                    value={transferForm.date}
                    onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Transfer Mode</Label>
                  <div className="flex space-x-4 mt-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="single-transfer"
                        name="transfer-mode"
                        checked={transferMode === 'single'}
                        onChange={() => setTransferMode('single')}
                      />
                      <Label htmlFor="single-transfer">Single Transfer</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="multiple-transfer"
                        name="transfer-mode"
                        checked={transferMode === 'multiple'}
                        onChange={() => setTransferMode('multiple')}
                      />
                      <Label htmlFor="multiple-transfer">Multiple Transfers</Label>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="from-account">From Account</Label>
                  <Select value={transferForm.fromAccountId} onValueChange={(value) => setTransferForm({ ...transferForm, fromAccountId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source account" />
                    </SelectTrigger>
                    <SelectContent>
                      {dashboardData?.accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} ({account.type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {transferMode === 'single' ? (
                  <>
                    <div>
                      <Label htmlFor="to-account">To Account</Label>
                      <Select value={transferForm.toAccountId} onValueChange={(value) => setTransferForm({ ...transferForm, toAccountId: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select destination account" />
                        </SelectTrigger>
                        <SelectContent>
                          {dashboardData?.accounts.filter(account => account.id !== transferForm.fromAccountId).map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name} ({account.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="transfer-amount">Amount</Label>
                      <Input
                        id="transfer-amount"
                        type="number"
                        step="0.01"
                        placeholder="Enter amount"
                        value={transferForm.amount}
                        onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="transfer-description">Description (Optional)</Label>
                      <Input
                        id="transfer-description"
                        placeholder="e.g., Student loan payment, Investment transfer"
                        value={transferForm.description}
                        onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                      />
                    </div>
                    <Button onClick={handleAddTransfer} className="w-full">
                      Record Transfer
                    </Button>
                  </>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="multiple-description">Description for All Transfers (Optional)</Label>
                      <Input
                        id="multiple-description"
                        placeholder="e.g., Paycheck distribution, Investment allocation"
                        value={transferDescription}
                        onChange={(e) => setTransferDescription(e.target.value)}
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-3">
                      <Label>Transfer Amounts to Accounts</Label>
                      {dashboardData?.accounts
                        .filter(account => account.id !== transferForm.fromAccountId)
                        .map((account) => (
                          <div key={account.id}>
                            <Label htmlFor={`transfer-${account.id}`}>
                              {account.name} ({account.type})
                            </Label>
                            <Input
                              id={`transfer-${account.id}`}
                              type="number"
                              step="0.01"
                              placeholder="Enter amount (leave empty to skip)"
                              value={multipleTransfers[account.id] || ''}
                              onChange={(e) => setMultipleTransfers({ 
                                ...multipleTransfers, 
                                [account.id]: e.target.value 
                              })}
                            />
                          </div>
                        ))}
                    </div>
                    <Button 
                      onClick={handleMultipleTransfers} 
                      className="w-full"
                      disabled={!transferForm.fromAccountId}
                    >
                      Record All Transfers for {transferForm.date}
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showAddIncome} onOpenChange={setShowAddIncome}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Coins className="w-4 h-4 mr-2" />
                Income
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Record Income</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="income-date">Date</Label>
                  <Input
                    id="income-date"
                    type="date"
                    value={incomeForm.date}
                    onChange={(e) => setIncomeForm({ ...incomeForm, date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="income-account">Deposit To Account</Label>
                  <Select value={incomeForm.accountId} onValueChange={(value) => setIncomeForm({ ...incomeForm, accountId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account for deposit" />
                    </SelectTrigger>
                    <SelectContent>
                      {dashboardData?.accounts.filter(account => account.type === 'asset').map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="income-amount">Amount</Label>
                  <Input
                    id="income-amount"
                    type="number"
                    step="0.01"
                    placeholder="Enter income amount"
                    value={incomeForm.amount}
                    onChange={(e) => setIncomeForm({ ...incomeForm, amount: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="income-frequency">Frequency</Label>
                  <Select value={incomeForm.frequency} onValueChange={(value: any) => setIncomeForm({ ...incomeForm, frequency: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one-off">One-time</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="income-description">Description (Optional)</Label>
                  <Input
                    id="income-description"
                    placeholder="e.g., Salary, Freelance payment, Investment dividend"
                    value={incomeForm.description}
                    onChange={(e) => setIncomeForm({ ...incomeForm, description: e.target.value })}
                  />
                </div>
                <Button onClick={handleAddIncome} className="w-full">
                  Record Income
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Worth</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(dashboardData?.netWorth || 0)}</div>
            {analyticsData?.netWorthChange && (
              <div className={`text-xs flex items-center gap-1 mt-1 ${analyticsData.netWorthChange.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {analyticsData.netWorthChange.amount >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {formatCurrency(analyticsData.netWorthChange.amount)} ({formatPercentage(analyticsData.netWorthChange.percentage)}) 
                <span className="text-muted-foreground">vs {getTimeRangeLabel(analyticsData.netWorthChange.period)} ago</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Liquid Cash</CardTitle>
            <PiggyBank className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(dashboardData?.liquidCash || 0)}</div>
            {analyticsData?.liquidCashChange && (
              <div className={`text-xs flex items-center gap-1 mt-1 ${analyticsData.liquidCashChange.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {analyticsData.liquidCashChange.amount >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {formatCurrency(analyticsData.liquidCashChange.amount)} ({formatPercentage(analyticsData.liquidCashChange.percentage)}) 
                <span className="text-muted-foreground">vs {getTimeRangeLabel(analyticsData.liquidCashChange.period)} ago</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(dashboardData?.totalAssets || 0)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Investment accounts and liquid assets
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Liabilities</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(dashboardData?.totalLiabilities || 0)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Credit cards, loans, and debts
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Investment Performance Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-600" />
              Investment Performance
            </CardTitle>
            <div className="flex items-center gap-2">
              <Label className="text-sm">Time Range:</Label>
              <Select value={investmentTimeRange} onValueChange={(value: '7d' | '30d' | '90d' | 'all') => setInvestmentTimeRange(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">7 Days</SelectItem>
                  <SelectItem value="30d">30 Days</SelectItem>
                  <SelectItem value="90d">90 Days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {investmentAnalytics && investmentAnalytics.valueHistory.length > 0 ? (
            <div className="space-y-6">
              {/* Investment Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg">
                  <p className="text-sm text-slate-600 font-medium">Current Value</p>
                  <p className="text-2xl font-bold text-purple-700">
                    {formatCurrency(investmentAnalytics.currentValue)}
                  </p>
                </div>
                <div className="text-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg">
                  <p className="text-sm text-slate-600 font-medium">Total P&L</p>
                  <p className={`text-2xl font-bold ${investmentAnalytics.plAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(investmentAnalytics.plAmount)}
                  </p>
                </div>
                <div className="text-center p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg">
                  <p className="text-sm text-slate-600 font-medium">Return %</p>
                  <p className={`text-2xl font-bold ${investmentAnalytics.plPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatPercentage(investmentAnalytics.plPercentage)}
                  </p>
                </div>
              </div>

              {/* Debug Information */}
              <div className="bg-slate-50 p-4 rounded-lg border">
                <h4 className="text-sm font-semibold text-slate-700 mb-3">Calculation Breakdown ({investmentAnalytics.debugInfo.lookbackDate} to today)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500">Historical Value</p>
                    <p className="font-semibold text-slate-800">{formatCurrency(investmentAnalytics.debugInfo.historicalValue)}</p>
                    <p className="text-xs text-slate-400">Value on {investmentAnalytics.debugInfo.lookbackDate}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Transfers In</p>
                    <p className="font-semibold text-green-600">+{formatCurrency(investmentAnalytics.debugInfo.totalTransfersIn)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Transfers Out</p>
                    <p className="font-semibold text-red-600">-{formatCurrency(investmentAnalytics.debugInfo.totalTransfersOut)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Income Added</p>
                    <p className="font-semibold text-blue-600">+{formatCurrency(investmentAnalytics.debugInfo.totalIncomeIn)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Net Cash Flow</p>
                    <p className={`font-semibold ${investmentAnalytics.debugInfo.netCashFlows >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {investmentAnalytics.debugInfo.netCashFlows >= 0 ? '+' : ''}{formatCurrency(investmentAnalytics.debugInfo.netCashFlows)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Investment Base</p>
                    <p className="font-semibold text-slate-800">{formatCurrency(investmentAnalytics.debugInfo.investmentBase)}</p>
                    <p className="text-xs text-slate-400">Historical + Transfers</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Expected Value</p>
                    <p className="font-semibold text-slate-600">
                      {formatCurrency(investmentAnalytics.debugInfo.adjustedHistoricalValue)}
                    </p>
                    <p className="text-xs text-slate-400">Without investment gains</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Actual P&L</p>
                    <p className={`font-semibold ${investmentAnalytics.plAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(investmentAnalytics.plAmount)}
                    </p>
                    <p className="text-xs text-slate-400">Pure investment performance</p>
                  </div>
                </div>
              </div>

              {/* Investment Chart */}
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={investmentAnalytics.valueHistory}>
                    <defs>
                      <linearGradient id="investmentValueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05}/>
                      </linearGradient>
                      <linearGradient id="plPercentGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => {
                        const d = new Date(date);
                        return `${d.getMonth() + 1}/${d.getDate()}`;
                      }}
                      fontSize={11}
                      stroke="#64748b"
                      tick={{ fill: '#64748b' }}
                    />
                    <YAxis 
                      yAxisId="value"
                      orientation="left"
                      tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                      fontSize={11}
                      stroke="#8b5cf6"
                      tick={{ fill: '#8b5cf6' }}
                    />
                    <YAxis 
                      yAxisId="percent"
                      orientation="right"
                      tickFormatter={(value) => `${value.toFixed(1)}%`}
                      fontSize={11}
                      stroke="#10b981"
                      tick={{ fill: '#10b981' }}
                    />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString('en-CA', { 
                        weekday: 'short', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                      formatter={(value: number, name: string) => {
                        if (name === 'value') return [formatCurrency(value), 'Portfolio Value'];
                        if (name === 'plPercent') return [`${value.toFixed(2)}%`, 'P&L %'];
                        return [value, name];
                      }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)'
                      }}
                    />
                    <Area
                      yAxisId="value"
                      type="monotone"
                      dataKey="value"
                      stroke="#8b5cf6"
                      strokeWidth={3}
                      fill="url(#investmentValueGradient)"
                      dot={false}
                      activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2, fill: '#ffffff' }}
                    />
                    <Line
                      yAxisId="percent"
                      type="monotone"
                      dataKey="plPercent"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 5, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
              <p className="text-slate-600 font-medium mb-2">No Investment Data Available</p>
              <p className="text-sm text-slate-400">Create investment accounts and add balances to track performance!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Account Breakdown and Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-slate-600" />
              Account Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardData?.accountBreakdown && dashboardData.accountBreakdown.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.accountBreakdown.map((account, index) => (
                  <div key={index} className="flex justify-between items-center p-4 border rounded-xl hover:shadow-md transition-shadow duration-200 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${account.type === 'asset' ? 'bg-green-500' : 'bg-red-500'}`} />
                      <div>
                        <p className="font-semibold text-slate-900">{account.name}</p>
                        <p className="text-sm text-slate-500 capitalize flex items-center gap-1">
                          {account.type === 'asset' ? '💰' : '💳'} {account.type}
                          {account.isInvestment && <span className="text-blue-600 font-medium">📈 Investment</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className={`font-bold text-lg ${account.type === 'asset' ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(account.balance)}
                        </p>
                        <p className="text-xs text-slate-400">
                          {((account.balance / (dashboardData?.totalAssets || 1)) * 100).toFixed(1)}% of assets
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const fullAccount = dashboardData?.accounts.find(a => a.name === account.name);
                          if (fullAccount) openEditAccountDialog(fullAccount);
                        }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 text-center">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                  <Building2 className="h-6 w-6 text-slate-400" />
                </div>
                <p className="text-slate-500 font-medium">No account data available</p>
                <p className="text-sm text-slate-400">Add accounts and update balances to get started!</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Net Worth Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsData?.netWorthHistory && analyticsData.netWorthHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={analyticsData.netWorthHistory}>
                  <defs>
                    <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => {
                      const d = new Date(date);
                      return `${d.getMonth() + 1}/${d.getDate()}`;
                    }}
                    fontSize={11}
                    stroke="#64748b"
                    tick={{ fill: '#64748b' }}
                  />
                  <YAxis 
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    fontSize={11}
                    stroke="#64748b"
                    tick={{ fill: '#64748b' }}
                  />
                  <Tooltip 
                    labelFormatter={(date) => new Date(date).toLocaleDateString('en-CA', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                    formatter={(value: number) => [formatCurrency(value), 'Net Worth']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#2563eb" 
                    strokeWidth={3}
                    fill="url(#netWorthGradient)"
                    dot={{ fill: '#2563eb', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: '#2563eb', strokeWidth: 2, fill: '#ffffff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48">
                <p className="text-muted-foreground">No historical data available yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PiggyBank className="h-5 w-5 text-green-600" />
              Liquid Cash Flow
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsData?.liquidCashHistory && analyticsData.liquidCashHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={analyticsData.liquidCashHistory}>
                  <defs>
                    <linearGradient id="liquidCashGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => {
                      const d = new Date(date);
                      return `${d.getMonth() + 1}/${d.getDate()}`;
                    }}
                    fontSize={11}
                    stroke="#64748b"
                    tick={{ fill: '#64748b' }}
                  />
                  <YAxis 
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    fontSize={11}
                    stroke="#64748b"
                    tick={{ fill: '#64748b' }}
                  />
                  <Tooltip 
                    labelFormatter={(date) => new Date(date).toLocaleDateString('en-CA', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                    formatter={(value: number) => [formatCurrency(value), 'Liquid Cash']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#10b981" 
                    strokeWidth={3}
                    fill="url(#liquidCashGradient)"
                    dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48">
                <p className="text-muted-foreground">No liquid cash history available yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-4 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-colors duration-200">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-lg">
                  💰
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Record Income</h4>
                  <p className="text-sm text-slate-600">Track salary, freelance, or investment income</p>
                </div>
              </div>
              <div className="flex items-start space-x-4 p-3 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 transition-colors duration-200">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-lg">
                  🔄
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Transfer Funds</h4>
                  <p className="text-sm text-slate-600">Move money between accounts or pay debts</p>
                </div>
              </div>
              <div className="flex items-start space-x-4 p-3 rounded-lg bg-gradient-to-r from-purple-50 to-violet-50 hover:from-purple-100 hover:to-violet-100 transition-colors duration-200">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-lg">
                  📊
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Update Balances</h4>
                  <p className="text-sm text-slate-600">Keep your financial snapshot current</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
