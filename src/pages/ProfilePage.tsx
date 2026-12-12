import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Shield, Laptop, Plus, X, Save } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Avatar, Button, FieldLabel, inputClass, Panel, textareaClass } from '../components/ui/Primitives';
import { formatRelativeTime } from '../utils/formatters';

export const ProfilePage: React.FC = () => {
  const { state, updateProfile } = useNexus();

  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [role, setRole] = useState(state.profile.role);
  const [bio, setBio] = useState(state.profile.bio);
  const [timezone, setTimezone] = useState(state.profile.timezone);
  const [avatarColor, setAvatarColor] = useState(state.profile.avatarColor);
  const [weeklyGoalTasks, setWeeklyGoalTasks] = useState(String(state.profile.weeklyGoalTasks));
  const [skills, setSkills] = useState<string[]>(state.profile.skills);
  const [newSkill, setNewSkill] = useState('');

  const myTasks = useMemo(
    () => state.tasks.filter((t) => t.assigneeId === state.profile.id),
    [state.tasks, state.profile.id]
  );
  const myCompleted = myTasks.filter((t) => t.status === 'completed').length;
  const myActive = myTasks.length - myCompleted;
  const goalPct = Math.min(100, Math.round((myCompleted / Math.max(1, state.profile.weeklyGoalTasks)) * 100));

  const COLORS = ['#6366F1', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      bio: bio.trim(),
      timezone,
      avatarColor,
      skills,
      weeklyGoalTasks: Math.max(1, Number(weeklyGoalTasks) || 8),
    });
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s || skills.includes(s)) return;
    setSkills([...skills, s]);
    setNewSkill('');
  };

  return (
    <div className="max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column: Summary & Personal Telemetry */}
      <div className="lg:col-span-4 space-y-4">
        <Panel className="p-5">
          <div className="flex items-center gap-3.5">
            <Avatar name={name || state.profile.name} color={avatarColor} size="lg" statusDot="bg-emerald-400" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold truncate">{state.profile.name}</h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">{state.profile.role}</p>
              <p className="text-[11px] font-mono text-[var(--text-muted)] truncate mt-0.5">{state.profile.email}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-[var(--text-secondary)] leading-relaxed">{state.profile.bio}</p>

          <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--text-muted)]">
                <Clock className="w-3 h-3 text-sky-400" />
                My Active
              </div>
              <p className="text-lg font-semibold font-mono tabular-nums mt-1">{myActive}</p>
            </div>
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--text-muted)]">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                Completed
              </div>
              <p className="text-lg font-semibold font-mono tabular-nums mt-1">{myCompleted}</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-[var(--text-muted)]">Weekly Delivery Goal</span>
              <span className="font-mono tabular-nums">
                {myCompleted} / {state.profile.weeklyGoalTasks} ({goalPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
        </Panel>

        <Panel className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            Active Sessions (Demo)
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <div>
                  <p className="font-medium">Desktop Browser · Windows</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Current session · Active now</p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-emerald-400">Active</span>
            </div>
          </div>
        </Panel>
      </div>

      {/* Right Column: Editable Form + Recent Activity */}
      <div className="lg:col-span-8 space-y-4">
        <Panel className="p-5">
          <div className="pb-3 mb-4 border-b border-[var(--border-hairline)]">
            <h3 className="text-sm font-semibold">Profile Details</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Changes sync immediately across the sidebar, team directory, and task assignments.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel>Full Name</FieldLabel>
                <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
              </div>
              <div>
                <FieldLabel>Email Address</FieldLabel>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel>Role / Title</FieldLabel>
                <input value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} />
              </div>
              <div>
                <FieldLabel>Timezone</FieldLabel>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass}>
                  <option value="UTC-05:00 (Eastern Time)">UTC-05:00 (Eastern Time)</option>
                  <option value="UTC-08:00 (Pacific Time)">UTC-08:00 (Pacific Time)</option>
                  <option value="UTC+00:00 (London / UTC)">UTC+00:00 (London / UTC)</option>
                  <option value="UTC+01:00 (Central European)">UTC+01:00 (Central European)</option>
                  <option value="UTC+09:00 (Tokyo)">UTC+09:00 (Tokyo)</option>
                </select>
              </div>
              <div>
                <FieldLabel>Weekly Task Target</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={weeklyGoalTasks}
                  onChange={(e) => setWeeklyGoalTasks(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Bio</FieldLabel>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className={textareaClass} />
            </div>

            <div>
              <FieldLabel>Avatar Color</FieldLabel>
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setAvatarColor(c)}
                    className={`w-6 h-6 rounded-md cursor-pointer border-2 ${
                      avatarColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <FieldLabel>Core Competencies</FieldLabel>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => setSkills(skills.filter((item) => item !== s))}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 max-w-xs">
                <input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Add skill..."
                  className={inputClass}
                />
                <Button type="button" variant="secondary" size="sm" onClick={addSkill}>
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[var(--border-hairline)]">
              <Button type="submit" variant="primary" size="md">
                <Save className="w-3.5 h-3.5" />
                Save Profile
              </Button>
            </div>
          </form>
        </Panel>

        <Panel className="p-5">
          <h3 className="text-sm font-semibold mb-3">Recent Personal Activity</h3>
          <div className="space-y-2.5">
            {state.activities
              .filter((a) => a.actorId === state.profile.id)
              .slice(0, 5)
              .map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[var(--border-hairline)] text-xs"
                >
                  <span className="text-[var(--text-secondary)] truncate">
                    You {act.action} <strong className="text-[var(--text-primary)]">{act.target}</strong>
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                    {formatRelativeTime(act.timestamp)}
                  </span>
                </div>
              ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};
