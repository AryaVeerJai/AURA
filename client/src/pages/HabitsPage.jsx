import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { habitAPI } from '../services/api';
import { Plus, Flame, Check, X, Trash2, Edit2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

const EMOJI_OPTIONS = ['⚡','🏃','📚','💧','🧘','💪','🎯','🍎','😴','✍️','🎨','🎵','🌱','🧠','💊'];
const COLOR_OPTIONS = ['#7F77DD','#1D9E75','#D85A30','#D4537E','#378ADD','#BA7517'];

function HabitModal({ habit, onClose, onSave }) {
  const [form, setForm] = useState(habit || {
    name: '', description: '', icon: '⚡', color: '#7F77DD', frequency: 'daily', targetCount: 1, unit: 'times',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Habit name is required');
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {habit ? 'Edit habit' : 'New habit'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5">
            <X size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Icon picker */}
          <div>
            <label className="block text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Icon</label>
            <div className="flex flex-wrap gap-2">
              {EMOJI_OPTIONS.map(e => (
                <button
                  key={e} type="button"
                  className="w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all"
                  style={{
                    background: form.icon === e ? 'rgba(127,119,221,0.2)' : 'var(--bg-secondary)',
                    border: `1px solid ${form.icon === e ? 'var(--aura)' : 'var(--border)'}`,
                  }}
                  onClick={() => setForm(f => ({ ...f, icon: e }))}
                >{e}</button>
              ))}
            </div>
          </div>

          {/* Color picker */}
          <div>
            <label className="block text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Color</label>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map(c => (
                <button
                  key={c} type="button"
                  className="w-7 h-7 rounded-full transition-transform"
                  style={{
                    background: c,
                    transform: form.color === c ? 'scale(1.25)' : 'scale(1)',
                    outline: form.color === c ? `2px solid ${c}` : 'none',
                    outlineOffset: '2px',
                  }}
                  onClick={() => setForm(f => ({ ...f, color: c }))}
                />
              ))}
            </div>
          </div>

          <input
            className="input-base"
            placeholder="Habit name (e.g. Read 30 minutes)"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Frequency</label>
              <select className="input-base" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Target</label>
              <div className="flex gap-2">
                <input
                  type="number" min="1" className="input-base"
                  value={form.targetCount}
                  onChange={e => setForm(f => ({ ...f, targetCount: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1">{habit ? 'Save' : 'Create habit'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function HabitCard({ habit, onEdit, onDelete }) {
  const qc = useQueryClient();

  const completeMutation = useMutation({
    mutationFn: () => habitAPI.complete(habit._id, { date: new Date() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['habits'] }); toast.success(`${habit.icon} Logged!`); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const uncompleteMutation = useMutation({
    mutationFn: () => habitAPI.uncomplete(habit._id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['habits'] }); toast.success('Undone'); },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isCompletedToday = habit.completions?.some(c => {
    const d = new Date(c.date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  });

  // Last 7 days completion map
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    const completed = habit.completions?.some(c => {
      const cd = new Date(c.date);
      cd.setHours(0, 0, 0, 0);
      return cd.getTime() === d.getTime();
    });
    return { date: d, completed };
  });

  const DAYS = ['S','M','T','W','T','F','S'];

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: `${habit.color}20` }}>
            {habit.icon}
          </div>
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{habit.name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{habit.frequency}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-lg hover:bg-white/5" onClick={() => onEdit(habit)}>
            <Edit2 size={13} style={{ color: 'var(--text-muted)' }} />
          </button>
          <button className="p-1.5 rounded-lg hover:bg-red-500/10" onClick={() => onDelete(habit._id)}>
            <Trash2 size={13} style={{ color: '#D4537E' }} />
          </button>
        </div>
      </div>

      {/* Streak */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <Flame size={16} style={{ color: habit.currentStreak > 0 ? '#D85A30' : 'var(--text-muted)' }} />
          <span className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>{habit.currentStreak}</span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>day streak</span>
        </div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Best: <span style={{ color: 'var(--text-secondary)' }}>{habit.longestStreak}d</span>
        </div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Total: <span style={{ color: 'var(--text-secondary)' }}>{habit.totalCompletions}</span>
        </div>
      </div>

      {/* Last 7 days */}
      <div className="flex gap-1.5 mb-4">
        {last7.map((day, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{DAYS[day.date.getDay()]}</span>
            <div
              className="w-full h-6 rounded-md"
              style={{
                background: day.completed ? habit.color : 'var(--bg-secondary)',
                opacity: day.completed ? 1 : 0.4,
              }}
            />
          </div>
        ))}
      </div>

      {/* Complete button */}
      <div className="flex gap-2">
        <button
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{
            background: isCompletedToday ? `${habit.color}20` : habit.color,
            color: isCompletedToday ? habit.color : '#fff',
            border: isCompletedToday ? `1px solid ${habit.color}40` : 'none',
          }}
          onClick={() => isCompletedToday ? uncompleteMutation.mutate() : completeMutation.mutate()}
          disabled={completeMutation.isPending || uncompleteMutation.isPending}
        >
          {isCompletedToday ? (
            <><Check size={15} /> Done today</>
          ) : (
            <><Check size={15} /> Mark complete</>
          )}
        </button>
        {isCompletedToday && (
          <button
            className="p-2.5 rounded-xl hover:bg-white/5"
            style={{ border: '1px solid var(--border)' }}
            onClick={() => uncompleteMutation.mutate()}
            title="Undo"
          >
            <RotateCcw size={15} style={{ color: 'var(--text-muted)' }} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function HabitsPage() {
  const [modal, setModal] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['habits'],
    queryFn: () => habitAPI.getAll().then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: habitAPI.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['habits'] }); toast.success('Habit created! 🎯'); setModal(null); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => habitAPI.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['habits'] }); toast.success('Habit updated'); setModal(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: habitAPI.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['habits'] }); toast.success('Habit archived'); },
  });

  const handleSave = (formData) => {
    if (modal?._id) updateMutation.mutate({ id: modal._id, data: formData });
    else createMutation.mutate(formData);
  };

  const habits = data?.habits || [];
  const completedToday = habits.filter(h => {
    const today = new Date(); today.setHours(0,0,0,0);
    return h.completions?.some(c => { const d = new Date(c.date); d.setHours(0,0,0,0); return d.getTime() === today.getTime(); });
  }).length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Habits</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {completedToday}/{habits.length} done today
          </p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal('new')}>
          <Plus size={16} /> New habit
        </button>
      </div>

      {/* Progress bar */}
      {habits.length > 0 && (
        <div className="card p-4">
          <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
            <span>Today's progress</span>
            <span>{completedToday}/{habits.length}</span>
          </div>
          <div className="h-2 rounded-full" style={{ background: 'var(--bg-secondary)' }}>
            <div
              className="h-2 rounded-full transition-all duration-500"
              style={{ width: `${habits.length ? (completedToday / habits.length) * 100 : 0}%`, background: 'var(--aura)' }}
            />
          </div>
        </div>
      )}

      {/* Habit grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-52 rounded-2xl" />)}
        </div>
      ) : habits.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">⚡</p>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>No habits yet</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>Build streaks, one day at a time</p>
          <button className="btn-primary" onClick={() => setModal('new')}>Create your first habit</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {habits.map(habit => (
            <HabitCard
              key={habit._id}
              habit={habit}
              onEdit={setModal}
              onDelete={(id) => { if (confirm('Archive this habit?')) deleteMutation.mutate(id); }}
            />
          ))}
        </div>
      )}

      {modal !== null && (
        <HabitModal
          habit={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
