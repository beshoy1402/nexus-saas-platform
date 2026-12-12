import { ProjectStatus, TaskPriority, TaskStatus, MemberAvailability } from '../types/nexus';

export const TASK_COLUMNS: {
  id: TaskStatus;
  label: string;
  dotColor: string;
  description: string;
}[] = [
  { id: 'backlog', label: 'Backlog', dotColor: '#64748b', description: 'Scoped & unscheduled' },
  { id: 'todo', label: 'To Do', dotColor: '#38bdf8', description: 'Ready for pickup' },
  { id: 'in_progress', label: 'In Progress', dotColor: '#818cf8', description: 'Active execution' },
  { id: 'review', label: 'Review', dotColor: '#f59e0b', description: 'PR / QA verification' },
  { id: 'completed', label: 'Completed', dotColor: '#10b981', description: 'Shipped & verified' },
];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; color: string; bg: string; border: string; rank: number }
> = {
  urgent: {
    label: 'Urgent',
    color: 'text-rose-400',
    bg: 'bg-rose-500/12',
    border: 'border-rose-500/25',
    rank: 4,
  },
  high: {
    label: 'High',
    color: 'text-amber-400',
    bg: 'bg-amber-500/12',
    border: 'border-amber-500/25',
    rank: 3,
  },
  medium: {
    label: 'Medium',
    color: 'text-sky-400',
    bg: 'bg-sky-500/12',
    border: 'border-sky-500/25',
    rank: 2,
  },
  low: {
    label: 'Low',
    color: 'text-slate-400',
    bg: 'bg-slate-500/12',
    border: 'border-slate-500/25',
    rank: 1,
  },
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; dot: string; text: string; bg: string; border: string }
> = {
  active: {
    label: 'Active',
    dot: 'bg-emerald-400',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  at_risk: {
    label: 'At Risk',
    dot: 'bg-rose-400',
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/20',
  },
  planned: {
    label: 'Planned',
    dot: 'bg-sky-400',
    text: 'text-sky-400',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/20',
  },
  completed: {
    label: 'Completed',
    dot: 'bg-indigo-400',
    text: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/20',
  },
};

export const AVAILABILITY_META: Record<
  MemberAvailability,
  { label: string; dot: string }
> = {
  online: { label: 'Online', dot: 'bg-emerald-400' },
  focus: { label: 'Deep Focus', dot: 'bg-indigo-400' },
  meeting: { label: 'In Meeting', dot: 'bg-amber-400' },
  offline: { label: 'Offline', dot: 'bg-slate-500' },
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function isOverdue(dateStr: string, status?: TaskStatus): boolean {
  if (!dateStr || status === 'completed') return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr < today;
}
