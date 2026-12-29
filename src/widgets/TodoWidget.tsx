import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Check, Calendar as CalIcon, Repeat, GripVertical } from 'lucide-react';
import type { TaskItem } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { todayIsoDate } from '@/utils/helpers';

const PRIORITY_BADGE: Record<TaskItem['priority'], { label: string; color: string }> = {
  high: { label: 'High', color: '#EF4444' },
  medium: { label: 'Med', color: '#F59E0B' },
  low: { label: 'Low', color: '#10B981' },
};

interface Props {
  expanded?: boolean;
}

export const TodoWidget: React.FC<Props> = ({ expanded = false }) => {
  const activeSpace = useActiveSpace();
  const addTask = useTabscapeStore((s) => s.addTask);
  const updateTask = useTabscapeStore((s) => s.updateTask);
  const deleteTask = useTabscapeStore((s) => s.deleteTask);
  const reorderTasks = useTabscapeStore((s) => s.reorderTasks);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [category, setCategory] = useState('Personal');
  const [dueDate, setDueDate] = useState(todayIsoDate());
  const [recurring, setRecurring] = useState<TaskItem['recurring']>('none');
  const [view, setView] = useState<'all' | 'today' | 'week'>('all');
  const [dragId, setDragId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const today = todayIsoDate();
  const weekCutoff = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  const tasks = useMemo(() => {
    const sorted = activeSpace.tasks.slice().sort((a, b) => a.order - b.order);
    if (view === 'today') return sorted.filter((t) => !t.dueDate || t.dueDate <= today);
    if (view === 'week') return sorted.filter((t) => !t.dueDate || t.dueDate <= weekCutoff);
    return sorted;
  }, [activeSpace.tasks, view, today, weekCutoff]);

  const completedCount = activeSpace.tasks.filter((t) => t.completed).length;
  const totalCount = activeSpace.tasks.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      completed: false,
      priority,
      dueDate: dueDate || null,
      category: category.trim() || 'General',
      recurring,
    });
    setTitle('');
  };

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Progress & Filter Tabs */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-0.5 p-0.5 rounded-full border text-[11.5px] font-semibold"
          style={{
            backgroundColor: 'var(--ts-surface-secondary)',
            borderColor: 'var(--ts-border)',
          }}
        >
          {(['all', 'today', 'week'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setView(tab)}
              className="px-2.5 py-1 rounded-full capitalize transition cursor-pointer"
              style={
                view === tab
                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                  : { color: 'var(--ts-fg-muted)' }
              }
            >
              {tab}
            </button>
          ))}
        </div>
        <span
          className="text-xs font-semibold tabular-nums"
          style={{ color: 'var(--ts-fg-muted)' }}
        >
          {completedCount}/{totalCount} · {progressPct}%
        </span>
      </div>

      {/* Progress Bar */}
      <div
        className="h-1.5 w-full rounded-full overflow-hidden"
        style={{ backgroundColor: 'var(--ts-surface-secondary)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progressPct}%`,
            backgroundColor: 'var(--ts-primary)',
          }}
        />
      </div>

      {/* Quick Add Form */}
      <form onSubmit={handleAdd} className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a new task…"
            aria-label="New task title"
            className="flex-1 px-3.5 py-2 text-[13px] font-normal ts-input"
          />
          <button
            type="submit"
            aria-label="Add task"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition hover:brightness-105 cursor-pointer shrink-0"
            style={{ backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {expanded && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
              aria-label="Priority"
              className="px-2.5 py-1 rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Due date"
              className="px-2.5 py-1 rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--ts-border)' }}
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              aria-label="Task category"
              className="w-28 px-2.5 py-1 rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--ts-border)' }}
            />
            <select
              value={recurring}
              onChange={(e) => setRecurring(e.target.value as TaskItem['recurring'])}
              aria-label="Recurrence"
              className="px-2.5 py-1 rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
        )}
      </form>

      {/* Task List */}
      <div className={`flex flex-col gap-1.5 overflow-y-auto ${expanded ? 'max-h-[58vh]' : 'max-h-56'}`}>
        {tasks.length === 0 ? (
          <div className="text-xs opacity-60 text-center py-6">
            All clear! Add a task to start your flow.
          </div>
        ) : (
          tasks.map((task) => {
            const p = PRIORITY_BADGE[task.priority];
            return (
              <div
                key={task.id}
                draggable
                onDragStart={() => setDragId(task.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId && dragId !== task.id) reorderTasks(dragId, task.id);
                  setDragId(null);
                }}
                className="group flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors"
                style={{ backgroundColor: 'var(--ts-surface-secondary)' }}
              >
                <GripVertical className="w-3.5 h-3.5 opacity-30 group-hover:opacity-60 cursor-grab shrink-0" />
                <button
                  type="button"
                  onClick={() => updateTask(task.id, { completed: !task.completed })}
                  aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                  className="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0 cursor-pointer"
                  style={{
                    borderColor: task.completed ? '#10B981' : p.color,
                    backgroundColor: task.completed ? '#10B981' : 'transparent',
                    color: '#FFFFFF',
                  }}
                >
                  {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  {editingId === task.id ? (
                    <input
                      type="text"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={() => {
                        if (editDraft.trim()) updateTask(task.id, { title: editDraft.trim() });
                        setEditingId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (editDraft.trim()) updateTask(task.id, { title: editDraft.trim() });
                          setEditingId(null);
                        }
                      }}
                      className="w-full px-2 py-0.5 text-xs font-semibold ts-input"
                    />
                  ) : (
                    <div
                      onDoubleClick={() => {
                        setEditingId(task.id);
                        setEditDraft(task.title);
                      }}
                      className={`text-xs font-semibold truncate cursor-text ${
                        task.completed ? 'line-through opacity-50' : ''
                      }`}
                    >
                      {task.title}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] opacity-65">
                    <span style={{ color: p.color }} className="font-bold">
                      {p.label}
                    </span>
                    <span>{task.category}</span>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-0.5">
                        <CalIcon className="w-2.5 h-2.5" />
                        {task.dueDate}
                      </span>
                    )}
                    {task.recurring !== 'none' && (
                      <span className="inline-flex items-center gap-0.5 capitalize">
                        <Repeat className="w-2.5 h-2.5" />
                        {task.recurring}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="opacity-0 group-hover:opacity-70 hover:!opacity-100 hover:text-rose-500 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default TodoWidget;
