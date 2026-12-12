import React, { useEffect, useState } from 'react';
import { useNexus } from '../../context/NexusContext';
import { Project, ProjectStatus } from '../../types/nexus';
import { Button, FieldLabel, inputClass, Modal, textareaClass } from '../ui/Primitives';

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  editingProject?: Project | null;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ open, onClose, editingProject }) => {
  const { state, createProject, updateProject } = useNexus();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [leadId, setLeadId] = useState(state.profile.id);
  const [dueDate, setDueDate] = useState('2026-12-30');
  const [budget, setBudget] = useState('80000');
  const [spent, setSpent] = useState('12000');
  const [revenueImpact, setRevenueImpact] = useState('45000');
  const [tagsText, setTagsText] = useState('Core, Q4');
  const [memberIds, setMemberIds] = useState<string[]>([state.profile.id]);

  useEffect(() => {
    if (editingProject) {
      setName(editingProject.name);
      setKey(editingProject.key);
      setDescription(editingProject.description);
      setStatus(editingProject.status);
      setLeadId(editingProject.leadId);
      setDueDate(editingProject.dueDate);
      setBudget(String(editingProject.budget));
      setSpent(String(editingProject.spent));
      setRevenueImpact(String(editingProject.revenueImpact));
      setTagsText(editingProject.tags.join(', '));
      setMemberIds(editingProject.memberIds);
    } else {
      setName('');
      setKey('');
      setDescription('');
      setStatus('active');
      setLeadId(state.team[0]?.id ?? state.profile.id);
      setDueDate('2026-12-30');
      setBudget('85000');
      setSpent('10000');
      setRevenueImpact('50000');
      setTagsText('Platform, Q4');
      setMemberIds(state.team.slice(0, 3).map((m) => m.id));
    }
  }, [editingProject, open, state.profile.id, state.team]);

  const toggleMember = (id: string) => {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanKey = (key.trim() || name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'NXS';
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      key: cleanKey,
      description: description.trim() || 'Enterprise delivery initiative.',
      status,
      leadId,
      memberIds: memberIds.length > 0 ? memberIds : [leadId],
      dueDate,
      budget: Math.max(0, Number(budget) || 0),
      spent: Math.max(0, Number(spent) || 0),
      revenueImpact: Math.max(0, Number(revenueImpact) || 0),
      tags,
    };

    if (editingProject) {
      updateProject(editingProject.id, payload);
    } else {
      createProject(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingProject ? `Edit ${editingProject.key} — ${editingProject.name}` : 'Create New Project'}
      subtitle="Define scope, ownership, timeline, and financial telemetry."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <FieldLabel>Project Name</FieldLabel>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Global Edge Cache v2"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Key</FieldLabel>
            <input
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase().slice(0, 5))}
              placeholder="EDGE"
              className={`${inputClass} font-mono uppercase`}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Description</FieldLabel>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Technical goals and measurable deliverables..."
            className={textareaClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel>Status</FieldLabel>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className={inputClass}>
              <option value="active">Active</option>
              <option value="planned">Planned</option>
              <option value="at_risk">At Risk</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <FieldLabel>Project Lead</FieldLabel>
            <select value={leadId} onChange={(e) => setLeadId(e.target.value)} className={inputClass}>
              {state.team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Target Due Date</FieldLabel>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel>Budget ($)</FieldLabel>
            <input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className={`${inputClass} tabular-nums`} />
          </div>
          <div>
            <FieldLabel>Spent ($)</FieldLabel>
            <input type="number" min={0} value={spent} onChange={(e) => setSpent(e.target.value)} className={`${inputClass} tabular-nums`} />
          </div>
          <div>
            <FieldLabel>ARR Impact ($)</FieldLabel>
            <input type="number" min={0} value={revenueImpact} onChange={(e) => setRevenueImpact(e.target.value)} className={`${inputClass} tabular-nums`} />
          </div>
        </div>

        <div>
          <FieldLabel>Tags (comma separated)</FieldLabel>
          <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} className={inputClass} />
        </div>

        <div>
          <FieldLabel>Assigned Contributors</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {state.team.map((m) => {
              const selected = memberIds.includes(m.id);
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => toggleMember(m.id)}
                  className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-medium'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingProject ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
