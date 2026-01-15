import { Layout } from "@/components/Layout";
import { StatsCard } from "@/components/StatsCard";
import { useStats } from "@/hooks/use-stats";
import { DollarSign, ShoppingBag, Wallet, TrendingUp } from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: stats, isLoading } = useStats();

  if (isLoading) {
    return (
      <Layout>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
           {[...Array(4)].map((_, i) => (
             <Skeleton key={i} className="h-40 rounded-2xl" />
           ))}
        </div>
        <Skeleton className="h-96 w-full rounded-2xl" />
      </Layout>
    );
  }

  if (!stats) return null;

  const chartData = [
    { name: 'Daily', income: stats.daily.earnings, expense: stats.daily.expenses },
    { name: 'Weekly', income: stats.weekly.earnings, expense: stats.weekly.expenses },
    { name: 'Monthly', income: stats.monthly.earnings, expense: stats.monthly.expenses },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-display text-foreground">Overview</h1>
        <p className="text-muted-foreground mt-1">Welcome back, here's what's happening today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard 
          title="Today's Earnings" 
          value={`$${stats.daily.earnings.toFixed(2)}`}
          icon={DollarSign}
          trend="+12%"
          trendUp={true}
        />
        <StatsCard 
          title="Active Orders" 
          value={stats.daily.orders.toString()}
          icon={ShoppingBag}
        />
        <StatsCard 
          title="Total Expenses" 
          value={`$${stats.total.expenses.toFixed(2)}`}
          icon={Wallet}
          className="dark:border-red-900/30"
        />
        <StatsCard 
          title="Net Profit" 
          value={`$${stats.total.net.toFixed(2)}`}
          icon={TrendingUp}
          trendUp={stats.total.net > 0}
          trend={stats.total.net > 0 ? "Profitable" : "Loss"}
        />
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h3 className="text-lg font-bold font-display mb-6">Financial Overview</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(value) => `$${value}`} 
              />
              <Tooltip 
                cursor={{ fill: 'hsl(var(--secondary))' }}
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '12px',
                  boxShadow: 'var(--shadow-lg)'
                }}
              />
              <Bar 
                dataKey="income" 
                name="Income" 
                fill="hsl(var(--primary))" 
                radius={[4, 4, 0, 0]} 
                barSize={40}
              />
              <Bar 
                dataKey="expense" 
                name="Expense" 
                fill="hsl(var(--destructive))" 
                radius={[4, 4, 0, 0]} 
                barSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
}
