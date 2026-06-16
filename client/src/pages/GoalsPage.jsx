import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { goalAPI } from '../services/api';
import { Plus, X, Trash2, Edit2, CheckCircle2, Circle, Target, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CATEGORIES = ['health','career','learning','finance','relationships','creativity','other'];
const CATEGORY_ICONS = { health:'💪', career:'💼', learning:'📚', finance:'💰', relationships:'❤️', creativity:'🎨', other:'🎯' };
const COLORS = ['#7F77DD','#1D9E75','#D85A30','#D4537E','#378ADD','#BA7517'];

function GoalModal({ goal, onClose, onSave }) {
  const [form, setForm] = useState(goal || {
    title: '', description: '', category: 'other', color: '#7F77DD',
    targetDate: '', milestones: [],
  });
  const [milestoneInput, setMilestoneInput] = useState('');

  const addMilestone = (e) => {
    if (e.key === 'Enter' && milestoneInput.trim()) {
      e.preventDefault();
      setForm(f => ({
        ...f,
        milestones: [...f.milestones, { title: milestoneInput.trim(), completed: false, order: f.milestones.length }],
      }));
      setMilestoneInput('');
    }
  };

  const removeMilestone = (i) => setForm(f => ({ ...f, milestones: f.milestones.filter((_, j) => j !== i) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Goal title is required');
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="card w-full max-w-lg p-6 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {goal ? 'Edit goal' : 'New goal'}
          </h2>
          <button onClick={onClose}><X size={16} style={{ color: 'var(--text-muted)' }} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="input-base text-base font-medium" placeholder="Goal title" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />

          <textarea className="input-base resize-none" placeholder="Description (optional)" rows={2}
            value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Category</label>
              <select className="input-base" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Target date</label>
              <input type="date" className="input-base" value={form.targetDate ? form.targetDate.split('T')[0] : ''}
                onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="block text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Color</label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button key={c} type="button" className="w-7 h-7 rounded-full transition-transform"
                  style={{ background: c, transform: form.color === c ? 'scale(1.25)' : 'scale(1)', outline: form.color === c ? `2px solid ${c}` : 'none', outlineOffset: '2px' }}
                  onClick={() => setForm(f => ({ ...f, color: c }))} />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Milestones (press Enter)</label>
            <input className="input-base" placeholder="Add milestone..." value={milestoneInput}
              onChange={e => setMilestoneInput(e.target.value)} onKeyDown={addMilestone} />
            {form.milestones?.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {form.milestones.map((m, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                    <Circle size={14} style={{ color: 'var(--text-muted)' }} />
                    <span className="flex-1 text-sm" style={{ color: 'var(--text-primary)' }}>{m.title}</span>
                    <button type="button" onClick={() => removeMilestone(i)}><X size={12} style={{ color: 'var(--text-muted)' }} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1">{goal ? 'Save' : 'Create goal'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GoalCard({ goal, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const qc = useQueryClient();

  const milestoneMutation = useMutation({
    mutationFn: ({ milestoneId, completed }) => goalAPI.updateMilestone(goal._id, milestoneId, { completed }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });

  const daysLeft = goal.targetDate
    ? Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="card p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
          style={{ background: `${goal.color}20` }}>
          {CATEGORY_ICONS[goal.category]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{goal.title}</p>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button className="p-1.5 rounded-lg hover:bg-white/5" onClick={() => onEdit(goal)}>
                <Edit2 size={13} style={{ color: 'var(--text-muted)' }} />
              </button>
              <button className="p-1.5 rounded-lg hover:bg-red-500/10" onClick={() => onDelete(goal._id)}>
                <Trash2 size={13} style={{ color: '#D4537E' }} />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="badge" style={{ background: `${goal.color}20`, color: goal.color }}>
              {goal.category}
            </span>
            {daysLeft !== null && (
              <span className="text-xs" style={{ color: daysLeft < 7 ? '#D4537E' : 'var(--text-muted)' }}>
                {daysLeft > 0 ? `${daysLeft}d left` : daysLeft === 0 ? 'Due today' : 'Overdue'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Progress</span>
          <span style={{ color: goal.color }}>{goal.progress}%</span>
        </div>
        <div className="h-2 rounded-full" style={{ background: 'var(--bg-secondary)' }}>
          <div className="h-2 rounded-full transition-all duration-500"
            style={{ width: `${goal.progress}%`, background: goal.color }} />
        </div>
      </div>

      {/* Milestones */}
      {goal.milestones?.length > 0 && (
        <div>
          <button
            className="flex items-center gap-1.5 text-xs mb-2 w-full"
            style={{ color: 'var(--text-secondary)' }}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {goal.milestones.filter(m => m.completed).length}/{goal.milestones.length} milestones
          </button>

          {expanded && (
            <div className="space-y-1.5 animate-fade-in">
              {goal.milestones.map(milestone => (
                <div key={milestone._id} className="flex items-center gap-2 p-2 rounded-lg cursor-pointer"
                  style={{ background: 'var(--bg-secondary)' }}
                  onClick={() => milestoneMutation.mutate({ milestoneId: milestone._id, completed: !milestone.completed })}>
                  {milestone.completed
                    ? <CheckCircle2 size={16} style={{ color: goal.color }} />
                    : <Circle size={16} style={{ color: 'var(--text-muted)' }} />
                  }
                  <span className={`text-sm ${milestone.completed ? 'line-through' : ''}`}
                    style={{ color: milestone.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                    {milestone.title}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GoalsPage() {
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState('active');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['goals', filter],
    queryFn: () => goalAPI.getAll({ status: filter }).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: goalAPI.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); toast.success('Goal created! 🎯'); setModal(null); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => goalAPI.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); toast.success('Goal updated'); setModal(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: goalAPI.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); toast.success('Goal deleted'); },
  });

  const handleSave = (formData) => {
    if (modal?._id) updateMutation.mutate({ id: modal._id, data: formData });
    else createMutation.mutate(formData);
  };

  const goals = data?.goals || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Goals</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{goals.length} {filter} goals</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal('new')}>
          <Plus size={16} /> New goal
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['active','completed','paused'].map(s => (
          <button key={s}
            className="px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{
              background: filter === s ? 'var(--aura)' : 'var(--bg-card)',
              color: filter === s ? '#fff' : 'var(--text-secondary)',
              border: '1px solid var(--border)',
            }}
            onClick={() => setFilter(s)}>
            {s.charAt(0).toUpperCase()+s.slice(1)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2].map(i => <div key={i} className="skeleton h-48 rounded-2xl" />)}
        </div>
      ) : goals.length === 0 ? (
        <div className="card p-12 text-center">
          <Target size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>No {filter} goals</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>Set a goal and work towards it daily</p>
          <button className="btn-primary" onClick={() => setModal('new')}>Create a goal</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(goal => (
            <GoalCard key={goal._id} goal={goal}
              onEdit={setModal}
              onDelete={(id) => { if (confirm('Delete this goal?')) deleteMutation.mutate(id); }} />
          ))}
        </div>
      )}

      {modal !== null && (
        <GoalModal
          goal={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
