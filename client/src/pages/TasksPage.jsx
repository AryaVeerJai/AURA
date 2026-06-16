import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskAPI } from '../services/api';
import { Plus, Search, Trash2, Edit2, CheckCircle2, Circle, ChevronDown, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['todo', 'in_progress', 'done'];

const priorityColor = { low: '#1D9E75', medium: '#BA7517', high: '#D85A30', urgent: '#D4537E' };

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState(task || {
    title: '', description: '', priority: 'medium', status: 'todo', dueDate: '', tags: [],
  });
  const [tagInput, setTagInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    onSave({ ...form, tags: form.tags || [] });
  };

  const addTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      setForm(f => ({ ...f, tags: [...(f.tags || []), tagInput.trim()] }));
      setTagInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="card w-full max-w-lg p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {task ? 'Edit task' : 'New task'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5">
            <X size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            className="input-base text-base font-medium"
            placeholder="Task title"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            autoFocus
          />
          <textarea
            className="input-base resize-none"
            placeholder="Description (optional)"
            rows={3}
            value={form.description || ''}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Priority</label>
              <select className="input-base" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Status</label>
              <select className="input-base" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Due date</label>
            <input
              type="date"
              className="input-base"
              value={form.dueDate ? form.dueDate.split('T')[0] : ''}
              onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Tags (press Enter)</label>
            <input
              className="input-base"
              placeholder="Add tag..."
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={addTag}
            />
            {form.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.tags.map((tag, i) => (
                  <span key={i} className="badge" style={{ background: 'rgba(127,119,221,0.15)', color: 'var(--aura)' }}>
                    {tag}
                    <button type="button" onClick={() => setForm(f => ({ ...f, tags: f.tags.filter((_, j) => j !== i) }))}>
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1">{task ? 'Save changes' : 'Create task'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [modal, setModal] = useState(null); // null | 'create' | task object
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => taskAPI.getAll(filters).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: taskAPI.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task created'); setModal(null); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to create task'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => taskAPI.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task updated'); setModal(null); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to update task'),
  });

  const deleteMutation = useMutation({
    mutationFn: taskAPI.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task deleted'); },
  });

  const toggleStatus = (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    updateMutation.mutate({ id: task._id, data: { status: newStatus } });
  };

  const handleSave = (formData) => {
    if (modal?._id) {
      updateMutation.mutate({ id: modal._id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const tasks = data?.tasks || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Tasks</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{data?.total || 0} total</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal('create')}>
          <Plus size={16} /> New task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            className="input-base pl-9"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          />
        </div>
        <select className="input-base w-auto" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="input-base w-auto" value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}>
          <option value="">All priorities</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Task list */}
      <div className="card divide-y" style={{ '--tw-divide-opacity': 1, borderColor: 'var(--border)' }}>
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4].map(i => <div key={i} className="skeleton h-14" />)}
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No tasks found. Create one to get started!</p>
          </div>
        ) : tasks.map(task => (
          <div key={task._id} className="flex items-center gap-3 p-4 hover:bg-white/2 transition-colors" style={{ borderColor: 'var(--border)' }}>
            <button onClick={() => toggleStatus(task)} className="flex-shrink-0">
              {task.status === 'done'
                ? <CheckCircle2 size={20} style={{ color: 'var(--aura)' }} />
                : <Circle size={20} style={{ color: 'var(--text-muted)' }} />
              }
            </button>

            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${task.status === 'done' ? 'line-through' : ''}`}
                style={{ color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                {task.title}
              </p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="badge" style={{ background: `${priorityColor[task.priority]}20`, color: priorityColor[task.priority] }}>
                  {task.priority}
                </span>
                {task.dueDate && (
                  <span className="text-xs" style={{ color: new Date(task.dueDate) < new Date() && task.status !== 'done' ? '#D4537E' : 'var(--text-muted)' }}>
                    Due {format(new Date(task.dueDate), 'MMM d')}
                  </span>
                )}
                {task.tags?.map(tag => (
                  <span key={tag} className="badge" style={{ background: 'rgba(127,119,221,0.1)', color: 'var(--aura)' }}>{tag}</span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button className="p-1.5 rounded-lg hover:bg-white/5" onClick={() => setModal(task)}>
                <Edit2 size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
              <button className="p-1.5 rounded-lg hover:bg-red-500/10" onClick={() => {
                if (confirm('Delete this task?')) deleteMutation.mutate(task._id);
              }}>
                <Trash2 size={14} style={{ color: '#D4537E' }} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modal !== null && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
