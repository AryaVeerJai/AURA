import { useQuery } from '@tanstack/react-query';
import { analyticsAPI, aiAPI, taskAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import { CheckSquare, Flame, Target, TrendingUp, Sparkles, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="card p-5">
    <div className="flex items-start justify-between mb-3">
      <div className="p-2 rounded-xl" style={{ background: `${color}20` }}>
        <Icon size={18} style={{ color }} />
      </div>
      {sub && <span className="text-xs font-medium px-2 py-0.5 rounded-lg" style={{ background: 'rgba(127,119,221,0.1)', color: 'var(--aura)' }}>{sub}</span>}
    </div>
    <p className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>{value}</p>
    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{label}</p>
  </div>
);

const TaskItem = ({ task }) => {
  const priorityColors = { low: '#1D9E75', medium: '#BA7517', high: '#D85A30', urgent: '#D4537E' };
  return (
    <div className="flex items-center gap-3 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: priorityColors[task.priority] }} />
      <span className="flex-1 text-sm" style={{ color: 'var(--text-primary)' }}>{task.title}</span>
      {task.dueDate && (
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {format(new Date(task.dueDate), 'MMM d')}
        </span>
      )}
      <span className={`badge status-${task.status}`}>{task.status.replace('_', ' ')}</span>
    </div>
  );
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => analyticsAPI.getDashboard().then(r => r.data),
  });

  const { data: todayData } = useQuery({
    queryKey: ['today-tasks'],
    queryFn: () => taskAPI.getToday().then(r => r.data),
  });

  const { data: briefingData, isLoading: briefingLoading } = useQuery({
    queryKey: ['daily-briefing'],
    queryFn: () => aiAPI.getBriefing().then(r => r.data),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* AI Daily Briefing */}
      <div className="card p-5" style={{ borderColor: 'rgba(127,119,221,0.3)' }}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} style={{ color: 'var(--aura)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--aura)' }}>AI Daily Briefing</span>
        </div>
        {briefingLoading ? (
          <div className="space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-2/3" />
          </div>
        ) : (
          <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
            {briefingData?.briefing || 'Your briefing is being prepared...'}
          </p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={CheckSquare}
          label="Tasks open"
          value={(stats?.tasks?.todo || 0) + (stats?.tasks?.in_progress || 0)}
          color="#7F77DD"
          sub={stats?.tasks?.overdue ? `${stats.tasks.overdue} overdue` : null}
        />
        <StatCard
          icon={CheckSquare}
          label="Completed"
          value={stats?.tasks?.done || 0}
          color="#1D9E75"
        />
        <StatCard
          icon={Flame}
          label="Active habits"
          value={stats?.habits?.length || 0}
          color="#D85A30"
        />
        <StatCard
          icon={Target}
          label="Active goals"
          value={stats?.goals?.find(g => g._id === 'active')?.count || 0}
          color="#378ADD"
        />
      </div>

      {/* Overdue warning */}
      {stats?.tasks?.overdue > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(212, 83, 126, 0.08)', border: '1px solid rgba(212,83,126,0.2)' }}>
          <AlertCircle size={16} style={{ color: '#D4537E' }} />
          <p className="text-sm" style={{ color: '#D4537E' }}>
            You have <strong>{stats.tasks.overdue}</strong> overdue task{stats.tasks.overdue !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {/* Today's tasks */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={16} style={{ color: 'var(--text-secondary)' }} />
          <h2 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Today's focus</h2>
          <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>
            {todayData?.tasks?.length || 0} tasks
          </span>
        </div>
        {todayData?.tasks?.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>
            No tasks due today. Add some from the Tasks page!
          </p>
        ) : (
          <div>
            {todayData?.tasks?.slice(0, 8).map(task => (
              <TaskItem key={task._id} task={task} />
            ))}
          </div>
        )}
      </div>

      {/* Habit streaks */}
      {stats?.habits?.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Flame size={16} style={{ color: '#D85A30' }} />
            <h2 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Habit streaks</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.habits.slice(0, 6).map(habit => (
              <div key={habit._id} className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{habit.name}</p>
                <p className="text-lg font-semibold mt-1" style={{ color: '#D85A30' }}>
                  {habit.currentStreak}
                  <span className="text-xs font-normal ml-1" style={{ color: 'var(--text-muted)' }}>days</span>
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {habit.weeklyCompletions}/7 this week
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
