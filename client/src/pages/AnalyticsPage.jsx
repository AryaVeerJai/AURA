import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';
import { TrendingUp, CheckSquare, Flame, Target, BarChart3 } from 'lucide-react';
import { format, subDays } from 'date-fns';

const COLORS = ['#7F77DD', '#1D9E75', '#D85A30', '#D4537E', '#378ADD'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="px-3 py-2 rounded-xl text-xs" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <p style={{ color: 'var(--text-secondary)' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
        ))}
      </div>
    );
  }
  return null;
};

function StatBox({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 rounded-xl" style={{ background: `${color}20` }}>
          <Icon size={16} style={{ color }} />
        </div>
        <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      </div>
      <p className="text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => analyticsAPI.getDashboard().then(r => r.data),
  });

  const { data: weekly } = useQuery({
    queryKey: ['weekly-report'],
    queryFn: () => analyticsAPI.getWeeklyReport().then(r => r.data),
  });

  const { data: heatmapData } = useQuery({
    queryKey: ['heatmap'],
    queryFn: () => analyticsAPI.getHeatmap().then(r => r.data),
  });

  // Build last 30 days activity chart from heatmap data
  const activityData = Array.from({ length: 30 }, (_, i) => {
    const date = format(subDays(new Date(), 29 - i), 'yyyy-MM-dd');
    const found = (dashboard?.activity || []).find(a => a._id === date);
    return {
      date: format(subDays(new Date(), 29 - i), 'MMM d'),
      tasks: found?.count || 0,
    };
  });

  // Task status pie data
  const taskPieData = dashboard?.tasks
    ? [
        { name: 'To Do', value: dashboard.tasks.todo || 0 },
        { name: 'In Progress', value: dashboard.tasks.in_progress || 0 },
        { name: 'Done', value: dashboard.tasks.done || 0 },
      ].filter(d => d.value > 0)
    : [];

  // Habit bar chart
  const habitChartData = (dashboard?.habits || [])
    .slice(0, 8)
    .map(h => ({
      name: h.name.length > 12 ? h.name.slice(0, 12) + '…' : h.name,
      streak: h.currentStreak,
      thisWeek: h.weeklyCompletions,
    }));

  // Goal category breakdown
  const goalCategoryData = (dashboard?.goals || []).map((g, i) => ({
    name: g._id || 'other',
    value: g.count,
    fill: COLORS[i % COLORS.length],
  }));

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Analytics</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Your productivity at a glance</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox icon={CheckSquare} label="Tasks done" value={dashboard?.tasks?.done || 0} color="#1D9E75" sub="total completed" />
        <StatBox icon={CheckSquare} label="This week" value={weekly?.tasksCompleted || 0} color="#7F77DD" sub={`${weekly?.tasksCreated || 0} created`} />
        <StatBox icon={Flame} label="Habits" value={dashboard?.habits?.length || 0} color="#D85A30" sub="active habits" />
        <StatBox icon={Target} label="Goals" value={dashboard?.goals?.find(g => g._id === 'active')?.count || 0} color="#378ADD"
          sub={`${Math.round(dashboard?.goals?.find(g => g._id === 'active')?.avgProgress || 0)}% avg progress`} />
      </div>

      {/* Activity chart - last 30 days */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={16} style={{ color: 'var(--text-secondary)' }} />
          <h2 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Tasks completed — last 30 days</h2>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={activityData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,119,221,0.08)" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              tickLine={false}
              axisLine={false}
              interval={4}
            />
            <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="tasks" fill="#7F77DD" radius={[4, 4, 0, 0]} name="Tasks" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Task status breakdown */}
        {taskPieData.length > 0 && (
          <div className="card p-5">
            <h2 className="text-sm font-medium mb-4" style={{ color: 'var(--text-primary)' }}>Task status breakdown</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={taskPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  paddingAngle={3} dataKey="value">
                  {taskPieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Habit streaks */}
        {habitChartData.length > 0 && (
          <div className="card p-5">
            <h2 className="text-sm font-medium mb-4" style={{ color: 'var(--text-primary)' }}>Habit streaks</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={habitChartData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} tickLine={false} axisLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="streak" fill="#D85A30" radius={[0, 4, 4, 0]} name="Streak (days)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Weekly habits completion */}
      {weekly?.habitsCompleted?.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-medium mb-4" style={{ color: 'var(--text-primary)' }}>Habit completions this week</h2>
          <div className="space-y-3">
            {weekly.habitsCompleted.map(h => (
              <div key={h._id} className="flex items-center gap-3">
                <span className="text-sm w-32 truncate" style={{ color: 'var(--text-secondary)' }}>{h.name}</span>
                <div className="flex-1 h-2 rounded-full" style={{ background: 'var(--bg-secondary)' }}>
                  <div className="h-2 rounded-full" style={{
                    width: `${Math.min((h.weekCompletions / 7) * 100, 100)}%`,
                    background: '#7F77DD',
                  }} />
                </div>
                <span className="text-xs w-10 text-right" style={{ color: 'var(--text-muted)' }}>{h.weekCompletions}/7</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!dashboard?.tasks?.done && !dashboard?.habits?.length && (
        <div className="card p-12 text-center">
          <TrendingUp size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>No data yet</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Complete tasks and habits to see your analytics</p>
        </div>
      )}
    </div>
  );
}
