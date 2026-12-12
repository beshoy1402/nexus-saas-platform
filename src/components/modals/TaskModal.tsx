import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { Task, TaskPriority, TaskStatus } from '../../types/nexus';
import { TASK_COLUMNS } from '../../utils/formatters';
import { Button, FieldLabel, inputClass, Modal, textareaClass } from '../ui/Primitives';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultStatus?: TaskStatus;
  defaultProjectId?: string;
  defaultDueDate?: string;
}

const AVAILABLE_LABELS = ['Frontend', 'API', 'Design', 'Infra', 'Security', 'QA', 'Billing', 'Performance', 'Auth', 'Workflow'];

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  onClose,
  editingTask,
  defaultStatus = 'todo',
  defaultProjectId,
  defaultDueDate,
}) => {
  const { state, createTask, updateTask, deleteTask } = useNexus();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [projectId, setProjectId] = useState(defaultProjectId ?? state.projects[0]?.id ?? '');
  const [assigneeId, setAssigneeId] = useState(state.team[0]?.id ?? state.profile.id);
  const [dueDate, setDueDate] = useState(defaultDueDate ?? '2026-12-20');
  const [estimateHours, setEstimateHours] = useState('6');
  const [labels, setLabels] = useState<string[]>(['Frontend']);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setProjectId(editingTask.projectId);
      setAssigneeId(editingTask.assigneeId);
      setDueDate(editingTask.dueDate);
      setEstimateHours(String(editingTask.estimateHours));
      setLabels(editingTask.labels);
    } else {
      setTitle('');
      setDescription('');
      setStatus(defaultStatus);
      setPriority('medium');
      setProjectId(defaultProjectId ?? state.projects[0]?.id ?? '');
      setAssigneeId(state.team[0]?.id ?? state.profile.id);
      setDueDate(defaultDueDate ?? '2026-12-20');
      setEstimateHours('6');
      setLabels(['Frontend']);
    }
  }, [editingTask, open, defaultStatus, defaultProjectId, defaultDueDate, state.projects, state.team, state.profile.id]);

  const toggleLabel = (lbl: string) => {
    setLabels((prev) => (prev.includes(lbl) ? prev.filter((l) => l !== lbl) : [...prev, lbl]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title: title.trim(),
      description: description.trim() || 'Execution item tracked in NEXUS.',
      status,
      priority,
      projectId: projectId || state.projects[0]?.id || '',
      assigneeId: assigneeId || state.profile.id,
      dueDate,
      labels: labels.length > 0 ? labels : ['Core'],
      estimateHours: Math.max(1, Number(estimateHours) || 4),
    };

    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      createTask(payload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingTask) return;
    deleteTask(editingTask.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? `Edit ${editingTask.code}` : 'Create Task'}
      subtitle={editingTask ? 'Modify specification, owner, priority, or workflow column.' : 'Schedule a new deliverable onto the workspace board.'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel>Task Title</FieldLabel>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement rate-limiting middleware for public API"
            className={inputClass}
          />
        </div>

        <div>
          <FieldLabel>Description</FieldLabel>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria, edge cases, and verification plan..."
            className={textareaClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Status</FieldLabel>
            <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className={inputClass}>
              {TASK_COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Priority</FieldLabel>
            <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={inputClass}>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Project</FieldLabel>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={inputClass}>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Assignee</FieldLabel>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className={inputClass}>
              {state.team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Due Date</FieldLabel>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel>Estimate (Hours)</FieldLabel>
            <input
              type="number"
              min={1}
              max={120}
              value={estimateHours}
              onChange={(e) => setEstimateHours(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Labels</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {AVAILABLE_LABELS.map((lbl) => {
              const selected = labels.includes(lbl);
              return (
                <button
                  type="button"
                  key={lbl}
                  onClick={() => toggleLabel(lbl)}
                  className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-medium'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
          {editingTask ? (
            <Button type="button" variant="danger" onClick={handleDelete}>
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingTask ? 'Save Task' : 'Create Task'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
