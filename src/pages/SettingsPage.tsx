import React, { useState } from 'react';
import { Sun, Moon, RotateCcw, Download, ShieldCheck, Palette, Sliders, Bell, Database } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { AccentPreset } from '../types/nexus';
import { Button, FieldLabel, inputClass, Modal, Panel } from '../components/ui/Primitives';

const ToggleRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div>
      <p className="text-xs font-medium text-[var(--text-primary)]">{label}</p>
      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 cursor-pointer ${
        checked ? 'bg-[var(--accent)]' : 'bg-[var(--bg-subtle)] border border-[var(--border-strong)]'
      }`}
    >
      <span
        className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  </div>
);

export const SettingsPage: React.FC = () => {
  const {
    state,
    updateSettings,
    updateNotificationPrefs,
    resetDemoData,
    exportWorkspaceJson,
    pushToast,
  } = useNexus();

  const [wsName, setWsName] = useState(state.settings.workspaceName);
  const [wsSlug, setWsSlug] = useState(state.settings.workspaceSlug);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const accents: { id: AccentPreset; label: string; color: string }[] = [
    { id: 'indigo', label: 'Indigo', color: '#6366f1' },
    { id: 'emerald', label: 'Emerald', color: '#10b981' },
    { id: 'sky', label: 'Sky', color: '#0ea5e9' },
    { id: 'amber', label: 'Amber', color: '#f59e0b' },
  ];

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      workspaceName: wsName.trim() || 'NEXUS Core',
      workspaceSlug: wsSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'nexus-core',
    });
  };

  const handleDownloadBackup = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.settings.workspaceSlug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Workspace JSON exported', variant: 'success' });
  };

  return (
    <div className="max-w-4xl space-y-5">
      {/* Appearance */}
      <Panel className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <Palette className="w-4 h-4 text-[var(--accent-text)]" />
          <div>
            <h2 className="text-sm font-semibold">Appearance & Interface</h2>
            <p className="text-xs text-[var(--text-muted)]">Customize color scheme, accent tokens, and motion density.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
              state.settings.theme === 'dark'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-2">
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                Dark Charcoal
              </span>
              {state.settings.theme === 'dark' && (
                <span className="text-[10px] font-mono text-[var(--accent-text)]">Active</span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Deep obsidian surfaces calibrated for low-glare precision work.
            </p>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
              state.settings.theme === 'light'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-2">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                Architectural Light
              </span>
              {state.settings.theme === 'light' && (
                <span className="text-[10px] font-mono text-[var(--accent-text)]">Active</span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              High-clarity daylight palette with crisp hairline contrast.
            </p>
          </button>
        </div>

        <div>
          <FieldLabel>Accent Color Token</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {accents.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => updateSettings({ accent: a.id })}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                  state.settings.accent === a.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.color }} />
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] pt-1">
          <ToggleRow
            label="Compact Workspace Density"
            description="Reduce container padding for higher information density on large screens."
            checked={state.settings.compactMode}
            onChange={(val) => updateSettings({ compactMode: val })}
          />
          <ToggleRow
            label="Reduced Motion"
            description="Minimize page transitions and spring animations."
            checked={state.settings.reducedMotion}
            onChange={(val) => updateSettings({ reducedMotion: val })}
          />
        </div>
      </Panel>

      {/* General Workspace Settings */}
      <Panel className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <Sliders className="w-4 h-4 text-[var(--accent-text)]" />
          <div>
            <h2 className="text-sm font-semibold">Workspace Configuration</h2>
            <p className="text-xs text-[var(--text-muted)]">Manage workspace identity and default workflow views.</p>
          </div>
        </div>

        <form onSubmit={handleSaveWorkspace} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Workspace Name</FieldLabel>
              <input value={wsName} onChange={(e) => setWsName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel>Workspace URL Slug</FieldLabel>
              <input value={wsSlug} onChange={(e) => setWsSlug(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <FieldLabel>Default Tasks View</FieldLabel>
              <select
                value={state.settings.defaultTaskView}
                onChange={(e) => updateSettings({ defaultTaskView: e.target.value as 'kanban' | 'list' })}
                className={inputClass}
              >
                <option value="kanban">Kanban Board (5 Columns)</option>
                <option value="list">List / Table View</option>
              </select>
            </div>
            <div className="flex justify-start sm:justify-end">
              <Button type="submit" variant="primary" size="md">
                Save Workspace
              </Button>
            </div>
          </div>
        </form>
      </Panel>

      {/* Notification Preferences */}
      <Panel className="p-5 space-y-2">
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <Bell className="w-4 h-4 text-[var(--accent-text)]" />
          <div>
            <h2 className="text-sm font-semibold">Notification Rules</h2>
            <p className="text-xs text-[var(--text-muted)]">Control which workspace events trigger alerts.</p>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          <ToggleRow
            label="In-App Live Alerts"
            description="Generate real-time notification center entries when tasks or projects change."
            checked={state.settings.notifications.inAppAlerts}
            onChange={(val) => updateNotificationPrefs({ inAppAlerts: val })}
          />
          <ToggleRow
            label="Task Assignment Notifications"
            description="Notify immediately when tasks are created or assigned to team members."
            checked={state.settings.notifications.taskAssignments}
            onChange={(val) => updateNotificationPrefs({ taskAssignments: val })}
          />
          <ToggleRow
            label="Due Date Reminders"
            description="Surface reminders 24 hours before task or project deadlines."
            checked={state.settings.notifications.dueReminders}
            onChange={(val) => updateNotificationPrefs({ dueReminders: val })}
          />
          <ToggleRow
            label="Daily Email Digest (Demo)"
            description="Receive a 08:00 summary of blocked and high-priority items."
            checked={state.settings.notifications.emailDigest}
            onChange={(val) => updateNotificationPrefs({ emailDigest: val })}
          />
        </div>
      </Panel>

      {/* Data & Demo Persistence */}
      <Panel className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <Database className="w-4 h-4 text-[var(--accent-text)]" />
          <div>
            <h2 className="text-sm font-semibold">Data & Demo Persistence</h2>
            <p className="text-xs text-[var(--text-muted)]">
              All state is persisted locally in your browser via <code className="font-mono">localStorage</code>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Tracking <strong className="font-mono">{state.projects.length}</strong> projects,{' '}
              <strong className="font-mono">{state.tasks.length}</strong> tasks, and{' '}
              <strong className="font-mono">{state.team.length}</strong> members locally.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleDownloadBackup}>
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmResetOpen(true)}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </Button>
          </div>
        </div>
      </Panel>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Demo Workspace?"
        subtitle="This restores all projects, tasks, events, and settings back to the original baseline demonstration dataset."
        maxWidth="max-w-md"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetDemoData();
              setConfirmResetOpen(false);
            }}
          >
            Restore Baseline Demo Data
          </Button>
        </div>
      </Modal>
    </div>
  );
};
