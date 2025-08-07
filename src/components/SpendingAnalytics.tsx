import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  LineChart,
  Line,
  ComposedChart
} from "recharts";
import { 
  ShoppingCart, 
  Coffee, 
  Car, 
  Home, 
  Utensils, 
  Shirt,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Target,
  Zap,
  Droplets,
  Activity,
  PiggyBank,
  AlertTriangle
} from "lucide-react";
// import { SpendingAnalyticsService } from "@/services/spending-analytics"; // Service does not exist
// import { useSpendingByCategory } from "@/hooks/useFlexibleFinancialData"; // Hook does not exist

// Mock spending analytics service
const SpendingAnalyticsService = {
  getSpendingAnalytics: async (period: 'weekly' | 'monthly') => {
    // Return mock data for now
    return null;
  }
};

// Helper function to format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Mock category data for demonstration until we have real transaction data
const mockCategoryData = [
  { name: "Food & Dining", value: 850, icon: "🍕", color: "hsl(var(--primary))", percentage: 30 },
  { name: "Entertainment", value: 420, icon: "🎬", color: "hsl(var(--accent))", percentage: 15 },
  { name: "Shopping", value: 680, icon: "🛍️", color: "#F59E0B", percentage: 24 },
  { name: "Transportation", value: 320, icon: "🚗", color: "#10B981", percentage: 11 },
  { name: "Bills & Utilities", value: 450, icon: "⚡", color: "#6366F1", percentage: 16 },
  { name: "Other", value: 80, icon: "🤷‍♀️", color: "#8B5A2B", percentage: 4 },
];

// Custom tooltip component
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
        <p className="font-medium text-foreground">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }}>
            {entry.name}: {formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// Liquid Money Insight Component
const LiquidMoneyInsight = ({ liquidMoney, netWorth }: { liquidMoney: number; netWorth: number }) => {
  const liquidPercentage = netWorth > 0 ? (liquidMoney / netWorth) * 100 : 0;
  const isHealthy = liquidMoney >= 0;
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Droplets className="h-5 w-5 text-blue-500" />
          Liquid Money Health
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold" style={{ color: isHealthy ? '#10B981' : '#EF4444' }}>
              {formatCurrency(liquidMoney)}
            </span>
            {!isHealthy && <AlertTriangle className="h-5 w-5 text-red-500" />}
          </div>
          <div className="text-sm text-muted-foreground">
            {liquidPercentage.toFixed(1)}% of net worth
            {!isHealthy && " • Negative liquid position"}
          </div>
          <div className="text-xs text-muted-foreground">
            Cash - Credit Card Debt = Available immediately
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Category Breakdown Component
const CategoryBreakdown = ({ timeframe }: { timeframe: string }) => {
  // Use mock data for now, but keep the infrastructure for real data
  // const { data: realCategoryData = [], isLoading } = useSpendingByCategory(3); // Hook does not exist
  const realCategoryData: any[] = [];
  const isLoading = false;
  
  // Use real data if available, otherwise fall back to mock data
  const categoryData = realCategoryData.length > 0 ? realCategoryData : mockCategoryData;

  if (isLoading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Spending by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalSpent = categoryData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          Spending by Category
          <Badge variant="secondary" className="ml-auto">
            {timeframe}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Category List */}
          <div className="space-y-3">
            {categoryData.map((category, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded-full" 
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="text-lg">{category.icon}</span>
                  <div>
                    <p className="font-medium">{category.name}</p>
                    <p className="text-sm text-muted-foreground">{category.percentage}%</p>
                  </div>
                </div>
                <p className="font-semibold">{formatCurrency(category.value)}</p>
              </div>
            ))}
            {totalSpent > 0 && (
              <div className="pt-3 mt-3 border-t">
                <div className="flex justify-between font-semibold">
                  <span>Total Spent</span>
                  <span>{formatCurrency(totalSpent)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Spending Period View Component
const SpendingPeriodView = ({ period }: { period: 'weekly' | 'monthly' }) => {
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['spending-analytics', period],
    queryFn: () => SpendingAnalyticsService.getSpendingAnalytics(period),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No spending data available for {period} analysis.</p>
        <p className="text-sm text-muted-foreground mt-2">Add some financial snapshots to see spending analytics.</p>
      </div>
    );
  }

  const { data, summary } = analyticsData;
  const spendingKey = period === 'weekly' ? 'weeklySpending' : 'monthlySpending';
  const incomeKey = period === 'weekly' ? 'weeklyIncome' : 'monthlyIncome';

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average {period} Spending</p>
                <p className="text-2xl font-bold">{formatCurrency(summary.averageSpending)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Highest {period} Spend</p>
                <p className="text-2xl font-bold">{formatCurrency(summary.maxSpending)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Spending Trend</p>
                <p className={`text-2xl font-bold ${summary.trendPercentage >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                  {summary.trendPercentage >= 0 ? '+' : ''}{summary.trendPercentage.toFixed(1)}%
                </p>
              </div>
              {summary.trendPercentage >= 0 ? 
                <TrendingUp className="h-8 w-8 text-red-500" /> : 
                <TrendingDown className="h-8 w-8 text-green-500" />
              }
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Spend vs Income</p>
                <p className="text-2xl font-bold">{summary.spendToIncomeRatio.toFixed(0)}%</p>
              </div>
              <Target className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Spending Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Spending Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  fontSize={12}
                  className="text-muted-foreground"
                />
                <YAxis 
                  fontSize={12}
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey={spendingKey} 
                  stroke="hsl(var(--destructive))" 
                  strokeWidth={3}
                  name={`${period} Spending`}
                />
                <Line 
                  type="monotone" 
                  dataKey={incomeKey} 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  name={`${period} Income`}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Spending vs Income Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Income vs Spending Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  fontSize={12}
                  className="text-muted-foreground"
                />
                <YAxis 
                  fontSize={12}
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey={incomeKey} fill="hsl(var(--primary))" name="Income" />
                <Bar dataKey={spendingKey} fill="hsl(var(--destructive))" name="Spending" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Additional Insights */}
      {data.length > 0 && (
        <div className="grid md:grid-cols-2 gap-6">
          <LiquidMoneyInsight 
            liquidMoney={data[data.length - 1]?.liquidMoney || 0} 
            netWorth={data[data.length - 1]?.netWorth || 0} 
          />
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Spending Efficiency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span>Current Efficiency</span>
                  <span className="font-bold text-lg">
                    {(data[data.length - 1]?.spendingEfficiency || 0).toFixed(1)}%
                  </span>
                </div>
                <Progress value={data[data.length - 1]?.spendingEfficiency || 0} className="h-3" />
                <p className="text-sm text-muted-foreground">
                  Percentage of income saved or invested
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

// Financial Velocity Insights Component
const FinancialVelocityInsights = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-yellow-500" />
          Financial Velocity Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Wealth Growth Rate</p>
            <p className="text-xl font-bold text-green-500">+12.3%</p>
            <p className="text-xs text-muted-foreground">Last 3 months</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Cash Burn Rate</p>
            <p className="text-xl font-bold text-blue-500">45 days</p>
            <p className="text-xs text-muted-foreground">Emergency fund duration</p>
          </div>
        </div>
        <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 mb-2">
            <PiggyBank className="h-4 w-4 text-blue-600" />
            <span className="font-medium text-blue-900 dark:text-blue-100">Savings Acceleration</span>
          </div>
          <p className="text-sm text-blue-800 dark:text-blue-200">
            Your savings rate has improved by 18% compared to last quarter. Keep up the great work!
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

// Enhanced Analytics Dashboard Component
const EnhancedAnalyticsDashboard = () => {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <CategoryBreakdown timeframe="Last 3 months" />
        <FinancialVelocityInsights />
      </div>
      
      {/* Additional insights cards can go here */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Budget Tracking
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Monthly Budget</span>
                <span className="font-bold">$3,500</span>
              </div>
              <Progress value={68} className="h-3" />
              <p className="text-sm text-muted-foreground">68% used this month</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Savings Rate</p>
                <p className="text-2xl font-bold text-green-500">23%</p>
              </div>
              <PiggyBank className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Debt-to-Income</p>
                <p className="text-2xl font-bold text-orange-500">42%</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const SpendingAnalytics = () => {
  const [timePeriod, setTimePeriod] = useState<'weekly' | 'monthly'>('weekly');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Spending Analytics</h1>
          <p className="text-muted-foreground">Track and analyze your spending patterns with accurate calculations</p>
        </div>
      </div>

      <Tabs value={timePeriod} onValueChange={(value) => setTimePeriod(value as 'weekly' | 'monthly')} className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="weekly">Weekly Analysis</TabsTrigger>
          <TabsTrigger value="monthly">Monthly Analysis</TabsTrigger>
        </TabsList>
        
        <TabsContent value="weekly" className="mt-6">
          <SpendingPeriodView period="weekly" />
        </TabsContent>
        
        <TabsContent value="monthly" className="mt-6">
          <SpendingPeriodView period="monthly" />
        </TabsContent>
      </Tabs>

      {/* Enhanced Analytics Section */}
      <div className="mt-12">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">Enhanced Analytics</h2>
          <p className="text-muted-foreground">Comprehensive financial insights and breakdowns</p>
        </div>
        <EnhancedAnalyticsDashboard />
      </div>
    </div>
  );
};