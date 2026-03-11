import { useQuery } from '@tanstack/react-query';
import { Users, TrendingUp, DollarSign, Target, ArrowUpRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { dashboardApi, dealsApi } from '@/utils/api';
import { formatCurrency, DEAL_STAGES } from '@/utils/helpers';
import type { DashboardStats, PipelineBoard } from '@/types';
import { useAuthStore } from '@/store/authStore';

const revenueData = [
  { month: 'Jan', revenue: 42000, deals: 8 },
  { month: 'Feb', revenue: 58000, deals: 12 },
  { month: 'Mar', revenue: 45000, deals: 9 },
  { month: 'Apr', revenue: 71000, deals: 14 },
  { month: 'May', revenue: 63000, deals: 11 },
  { month: 'Jun', revenue: 89000, deals: 18 },
];

const StatCard = ({ title, value, sub, icon: Icon, color }: {
  title: string; value: string; sub?: string; icon: React.ElementType; color: string;
}) => (
  <div className="card p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
      </div>
      <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const user = useAuthStore(s => s.user);
  const { data: statsData } = useQuery<{ data: DashboardStats }>({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.getStats,
  });
  const { data: pipelineData } = useQuery<{ data: PipelineBoard }>({
    queryKey: ['pipeline-board'],
    queryFn: dealsApi.getPipelineBoard,
  });

  const stats = statsData?.data;
  const pipeline = pipelineData?.data;

  const pipelineChartData = pipeline
    ? Object.entries(pipeline).map(([stage, data]) => ({
        stage: DEAL_STAGES[stage as keyof typeof DEAL_STAGES]?.label || stage,
        value: data.total,
        count: data.deals.length,
      })).filter(d => d.value > 0)
    : [];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-xl font-bold text-gray-900">Good morning, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 text-sm mt-0.5">Here's what's happening with your sales today.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <StatCard
          title="Total Contacts"
          value={stats?.contacts.total || '—'}
          sub={`${stats?.contacts.new_this_month || 0} new this month`}
          icon={Users}
          color="bg-blue-500"
        />
        <StatCard
          title="Revenue Won"
          value={stats ? formatCurrency(stats.revenue) : '—'}
          sub={`${stats?.deals.won || 0} deals closed`}
          icon={DollarSign}
          color="bg-green-500"
        />
        <StatCard
          title="Pipeline Value"
          value={stats ? formatCurrency(stats.pipeline) : '—'}
          sub="Weighted forecast"
          icon={TrendingUp}
          color="bg-brand-600"
        />
        <StatCard
          title="Win Rate"
          value={stats ? `${Math.round((parseInt(stats.deals.won) / (parseInt(stats.deals.total) || 1)) * 100)}%` : '—'}
          sub={`${stats?.deals.total || 0} total deals`}
          icon={Target}
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-gray-900">Revenue Overview</h2>
              <p className="text-xs text-gray-500 mt-0.5">Monthly revenue for 2024</p>
            </div>
            <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1 font-medium">
              <ArrowUpRight className="w-3 h-3" /> +12.5%
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v / 1000}k`} />
              <Tooltip formatter={(v) => [formatCurrency(Number(v)), 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pipeline by stage */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-1">Pipeline by Stage</h2>
          <p className="text-xs text-gray-500 mb-5">Current deal distribution</p>
          {pipelineChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={pipelineChartData} layout="vertical" margin={{ left: -10, right: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v / 1000}k`} />
                <YAxis dataKey="stage" type="category" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={80} />
                <Tooltip formatter={(v) => [formatCurrency(Number(v)), 'Value']} />
                <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-gray-400 text-sm">
              No pipeline data yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
