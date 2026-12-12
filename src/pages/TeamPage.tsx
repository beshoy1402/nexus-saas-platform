import React, { useMemo, useState } from 'react';
import { Search, UserPlus, LayoutGrid, List, Pencil, Trash2, MapPin, Mail } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { MemberAvailability, TeamMember } from '../types/nexus';
import { AVAILABILITY_META } from '../utils/formatters';
import { Avatar, Button, FieldLabel, inputClass, Modal, Panel } from '../components/ui/Primitives';

export const TeamPage: React.FC = () => {
  const { state, addTeamMember, updateTeamMember, removeTeamMember } = useNexus();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState<TeamMember['department']>('Engineering');
  const [availability, setAvailability] = useState<MemberAvailability>('online');
  const [capacityHours, setCapacityHours] = useState('40');
  const [location, setLocation] = useState('Remote');
  const [avatarColor, setAvatarColor] = useState('#6366F1');

  const openInvite = () => {
    setEditingMember(null);
    setName('');
    setEmail('');
    setRole('Senior Engineer');
    setDepartment('Engineering');
    setAvailability('online');
    setCapacityHours('40');
    setLocation('San Francisco, US');
    setAvatarColor('#6366F1');
    setModalOpen(true);
  };

  const openEdit = (m: TeamMember) => {
    setEditingMember(m);
    setName(m.name);
    setEmail(m.email);
    setRole(m.role);
    setDepartment(m.department);
    setAvailability(m.availability);
    setCapacityHours(String(m.capacityHours));
    setLocation(m.location);
    setAvatarColor(m.avatarColor);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const payload = {
      name: name.trim(),
      email: email.trim(),
      role: role.trim() || 'Engineer',
      department,
      availability,
      capacityHours: Math.max(8, Number(capacityHours) || 40),
      location: location.trim() || 'Remote',
      avatarColor,
    };
    if (editingMember) {
      updateTeamMember(editingMember.id, payload);
    } else {
      addTeamMember(payload);
    }
    setModalOpen(false);
  };

  const enrichedTeam = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.team
      .filter((m) => {
        if (deptFilter !== 'all' && m.department !== deptFilter) return false;
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q)
        );
      })
      .map((member) => {
        const assigned = state.tasks.filter((t) => t.assigneeId === member.id);
        const active = assigned.filter((t) => t.status !== 'completed');
        const completed = assigned.filter((t) => t.status === 'completed');
        const activeHours = active.reduce((sum, t) => sum + t.estimateHours, 0);
        const utilization = Math.min(100, Math.round((activeHours / Math.max(1, member.capacityHours)) * 100));
        return { member, activeCount: active.length, completedCount: completed.length, activeHours, utilization };
      });
  }, [state.team, state.tasks, search, deptFilter]);

  const COLORS = ['#6366F1', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6'];

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members, roles, location..."
              className="w-full h-8 pl-8 pr-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="all">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Design">Design</option>
            <option value="Product">Product</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Operations">Operations</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded cursor-pointer ${
                viewMode === 'grid' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded cursor-pointer ${
                viewMode === 'list' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
          <Button variant="primary" size="sm" onClick={openInvite}>
            <UserPlus className="w-3.5 h-3.5" />
            Add Member
          </Button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrichedTeam.map(({ member, activeCount, completedCount, activeHours, utilization }) => {
            const av = AVAILABILITY_META[member.availability];
            const isSelf = member.id === state.profile.id;
            return (
              <Panel key={member.id} className="p-4 flex flex-col justify-between hover:border-[var(--border-strong)] group">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={member.name} color={member.avatarColor} size="lg" statusDot={av.dot} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-semibold truncate">{member.name}</h3>
                          {isSelf && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate">{member.role}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{member.department}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(member)}
                        aria-label={`Edit ${member.name}`}
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!isSelf && (
                        <button
                          onClick={() => removeTeamMember(member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="p-1.5 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                      <p className="text-[10px] text-[var(--text-muted)] uppercase">Active</p>
                      <p className="text-sm font-semibold font-mono tabular-nums mt-0.5">{activeCount}</p>
                    </div>
                    <div className="p-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                      <p className="text-[10px] text-[var(--text-muted)] uppercase">Done</p>
                      <p className="text-sm font-semibold font-mono text-emerald-400 tabular-nums mt-0.5">
                        {completedCount}
                      </p>
                    </div>
                    <div className="p-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                      <p className="text-[10px] text-[var(--text-muted)] uppercase">Load</p>
                      <p className="text-sm font-semibold font-mono tabular-nums mt-0.5">{activeHours}h</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--text-muted)]">Sprint Capacity Utilization</span>
                      <span className="font-mono tabular-nums">{utilization}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          utilization > 85 ? 'bg-amber-400' : 'bg-[var(--accent)]'
                        }`}
                        style={{ width: `${utilization}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 shrink-0" />
                      {member.email}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 ml-2">
                      <MapPin className="w-3 h-3" />
                      {member.location}
                    </span>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-4">Member</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Active / Done</th>
                  <th className="py-2.5 px-3">Capacity</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                {enrichedTeam.map(({ member, activeCount, completedCount, utilization }) => {
                  const av = AVAILABILITY_META[member.availability];
                  const isSelf = member.id === state.profile.id;
                  return (
                    <tr key={member.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={member.name} color={member.avatarColor} size="sm" statusDot={av.dot} />
                          <div>
                            <p className="font-medium text-[var(--text-primary)]">{member.name}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{member.role}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{member.department}</td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1.5 text-[11px]">
                          <span className={`w-1.5 h-1.5 rounded-full ${av.dot}`} />
                          {av.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {activeCount} active · <span className="text-emerald-400">{completedCount} done</span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">{utilization}%</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(member)}
                            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => removeTeamMember(member.id)}
                              className="p-1.5 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMember ? `Edit ${editingMember.name}` : 'Add Team Member'}
        subtitle="Manage directory access, department, and weekly sprint capacity."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Full Name</FieldLabel>
              <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel>Work Email</FieldLabel>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Role / Title</FieldLabel>
              <input value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel>Department</FieldLabel>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as TeamMember['department'])}
                className={inputClass}
              >
                <option value="Engineering">Engineering</option>
                <option value="Design">Design</option>
                <option value="Product">Product</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Operations">Operations</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>Availability</FieldLabel>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as MemberAvailability)}
                className={inputClass}
              >
                <option value="online">Online</option>
                <option value="focus">Deep Focus</option>
                <option value="meeting">In Meeting</option>
                <option value="offline">Offline</option>
              </select>
            </div>
            <div>
              <FieldLabel>Weekly Cap (h)</FieldLabel>
              <input
                type="number"
                min={8}
                max={60}
                value={capacityHours}
                onChange={(e) => setCapacityHours(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel>Location</FieldLabel>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel>Avatar Badge Color</FieldLabel>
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
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingMember ? 'Save Member' : 'Invite Member'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
