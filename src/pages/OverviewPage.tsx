import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  TrendingUp,
  DollarSign,
  Plus,
  ArrowUpRight,
  Calendar,
  Activity,
  RefreshCw,
  Check,
  Kanban,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Avatar, Button, Panel, SkeletonBlock } from '../components/ui/Primitives';
import {
  TASK_COLUMNS,
  PRIORITY_META,
  PROJECT_STATUS_META,
  formatCurrency,
  formatShortDate,
  formatRelativeTime,
  isOverdue,
} from '../utils/formatters';
import { ProjectModal } from '../components/modals/ProjectModal';
import { TaskModal } from '../components/modals/TaskModal';
import { Task } from '../types/nexus';

export const OverviewPage: React.FC = () => {
  const { state, moveTaskStatus } = useNexus();
  const navigate = useNavigate();

  const [revRange, setRevRange] = useState<'3m' | '6m'>('6m');
  const [revMetric, setRevMetric] = useState<'mrr' | 'arrRunRate'>('mrr');
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const totalProjects = state.projects.length;
  const activeProjectsCount = state.projects.filter((p) => p.status === 'active').length;
  const atRiskCount = state.projects.filter((p) => p.status === 'at_risk').length;

  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.status === 'completed').length;
  const activeTasks = totalTasks - completedTasks;
  const urgentOpenTasks = state.tasks.filter((t) => t.status !== 'completed' && t.priority === 'urgent').length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Team productivity combines completion velocity & active review/execution ratio
  const inExecutionOrDone = state.tasks.filter(
    (t) => t.status === 'completed' || t.status === 'review' || t.status === 'in_progress'
  ).length;
  const teamProductivity = totalTasks > 0 ? Math.min(99, Math.round((inExecutionOrDone / totalTasks) * 100)) : 0;

  const latestRev = state.revenueSeries[state.revenueSeries.length - 1];
  const prevRev = state.revenueSeries[state.revenueSeries.length - 2];
  const currentMrr = latestRev?.mrr ?? 246900;
  const mrrGrowthPct = prevRev ? (((currentMrr - prevRev.mrr) / prevRev.mrr) * 100).toFixed(1) : '13.0';

  const chartRevenueData = useMemo(
    () => (revRange === '3m' ? state.revenueSeries.slice(-3) : state.revenueSeries),
    [state.revenueSeries, revRange]
  );

  const pipelineChartData = useMemo(
    () =>
      TASK_COLUMNS.map((col) => ({
        name: col.label,
        count: state.tasks.filter((t) => t.status === col.id).length,
        color: col.dotColor,
      })),
    [state.tasks]
  );

  const projectProgressList = useMemo(() => {
    return state.projects.slice(0, 5).map((p) => {
      const pTasks = state.tasks.filter((t) => t.projectId === p.id);
      const done = pTasks.filter((t) => t.status === 'completed').length;
      const pct = pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : p.status === 'completed' ? 100 : 0;
      const lead = state.team.find((m) => m.id === p.leadId);
      return { project: p, total: pTasks.length, done, pct, lead };
    });
  }, [state.projects, state.tasks, state.team]);

  const upcomingDeadlines = useMemo(() => {
    return [...state.tasks]
      .filter((t) => t.status !== 'completed')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [state.tasks]);

  const triggerTelemetrySync = () => {
    setIsRefreshing(true);
    window.setTimeout(() => setIsRefreshing(false), 450);
  };

  return (
    <div className="space-y-5">
      {/* Top Demo Banner + Quick Actions Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-1">
        <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-panel)] font-mono text-[11px] text-[var(--accent-text)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            DEMO TELEMETRY
          </span>
          <span className="truncate">
            Changes persist locally in browser storage. Live metrics reflect workspace state.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="xs" onClick={triggerTelemetrySync}>
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Sync Telemetry
          </Button>
          <Button variant="secondary" size="xs" onClick={() => navigate('/tasks')}>
            <Kanban className="w-3.5 h-3.5" />
            Kanban Board
          </Button>
          <Button variant="secondary" size="xs" onClick={() => setProjectModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            New Project
          </Button>
          <Button
            variant="primary"
            size="xs"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* KPI Bento Strip */}
      {isRefreshing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Panel key={i} className="p-4 space-y-3">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-7 w-16" />
              <SkeletonBlock className="h-3 w-32" />
            </Panel>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <Panel
            onClick={() => navigate('/projects')}
            className="p-4 hover:border-[var(--border-strong)] cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Total Projects</span>
              <FolderKanban className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{totalProjects}</span>
              <span className="text-[11px] font-mono text-emerald-400">{activeProjectsCount} active</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              {atRiskCount > 0 ? `${atRiskCount} initiative flagged at risk` : 'All initiatives nominal'}
            </p>
          </Panel>

          <Panel
            onClick={() => navigate('/tasks')}
            className="p-4 hover:border-[var(--border-strong)] cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Active Tasks</span>
              <Clock className="w-4 h-4 text-[var(--text-muted)] group-hover:text-sky-400 transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{activeTasks}</span>
              <span className="text-[11px] font-mono text-rose-400">{urgentOpenTasks} urgent</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              Across Backlog, To Do, In Progress & Review
            </p>
          </Panel>

          <Panel
            onClick={() => navigate('/tasks')}
            className="p-4 hover:border-[var(--border-strong)] cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Completed Tasks</span>
              <CheckCircle2 className="w-4 h-4 text-[var(--text-muted)] group-hover:text-emerald-400 transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{completedTasks}</span>
              <span className="text-[11px] font-mono text-emerald-400">{completionRate}% rate</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              {completedTasks} of {totalTasks} scoped deliverables shipped
            </p>
          </Panel>

          <Panel
            onClick={() => navigate('/team')}
            className="p-4 hover:border-[var(--border-strong)] cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Team Productivity</span>
              <TrendingUp className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{teamProductivity}%</span>
              <span className="text-[11px] font-mono text-[var(--accent-text)]">{state.team.length} members</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              Execution & review throughput efficiency
            </p>
          </Panel>

          <Panel
            onClick={() => navigate('/analytics')}
            className="p-4 hover:border-[var(--border-strong)] cursor-pointer group sm:col-span-2 xl:col-span-1"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Revenue Overview</span>
              <DollarSign className="w-4 h-4 text-[var(--text-muted)] group-hover:text-emerald-400 transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(currentMrr)}
              </span>
              <span className="text-[11px] font-mono text-emerald-400">+{mrrGrowthPct}% MoM</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              ARR run rate {formatCurrency(latestRev?.arrRunRate ?? 2962800)} (demo)
            </p>
          </Panel>
        </div>
      )}

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Revenue Overview Chart */}
        <Panel className="lg:col-span-7 p-4 md:p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Revenue Trajectory (Demo)</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Recurring subscription expansion vs target benchmark
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                <button
                  onClick={() => setRevMetric('mrr')}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    revMetric === 'mrr' ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  MRR
                </button>
                <button
                  onClick={() => setRevMetric('arrRunRate')}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    revMetric === 'arrRunRate' ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  ARR
                </button>
              </div>
              <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                <button
                  onClick={() => setRevRange('3m')}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    revRange === '3m' ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  3M
                </button>
                <button
                  onClick={() => setRevRange('6m')}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    revRange === '6m' ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  6M
                </button>
              </div>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartRevenueData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="nexusRevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(value: number) => [formatCurrency(value), revMetric === 'mrr' ? 'MRR' : 'ARR Run Rate']}
                />
                <Area
                  type="monotone"
                  dataKey={revMetric}
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#nexusRevFill)"
                  animationDuration={500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Live Task Pipeline Distribution */}
        <Panel className="lg:col-span-5 p-4 md:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Execution Pipeline</h2>
              <p className="text-xs text-[var(--text-muted)]">Live task count across 5 Kanban stages</p>
            </div>
            <button
              onClick={() => navigate('/tasks')}
              className="inline-flex items-center gap-1 text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Open Board <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineChartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-hover)' }}
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} animationDuration={450}>
                  {pipelineChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Bottom Grid: Project Progress, Upcoming Deadlines, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Project Progress */}
        <Panel className="lg:col-span-4 p-4 md:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-sm font-semibold">Project Progress</h2>
            <button
              onClick={() => navigate('/projects')}
              className="text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="space-y-3.5">
            {projectProgressList.map(({ project, total, done, pct, lead }) => {
              const statusMeta = PROJECT_STATUS_META[project.status];
              return (
                <div
                  key={project.id}
                  onClick={() => navigate('/projects')}
                  className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                        {project.key}
                      </span>
                      <span className="text-xs font-medium truncate">{project.name}</span>
                    </div>
                    <span className={`text-[10px] font-medium shrink-0 ${statusMeta.text}`}>{statusMeta.label}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-secondary)] tabular-nums shrink-0">
                      {pct}% ({done}/{total})
                    </span>
                  </div>
                  {lead && (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Lead: {lead.name}</span>
                      <span>Due {formatShortDate(project.dueDate)}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>

        {/* Upcoming Deadlines */}
        <Panel className="lg:col-span-4 p-4 md:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
              <h2 className="text-sm font-semibold">Upcoming Deadlines</h2>
            </div>
            <button
              onClick={() => navigate('/calendar')}
              className="text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">All tasks completed.</p>
            ) : (
              upcomingDeadlines.map((task) => {
                const pMeta = PRIORITY_META[task.priority];
                const overdue = isOverdue(task.dueDate, task.status);
                const assignee = state.team.find((m) => m.id === task.assigneeId);

                return (
                  <div key={task.id} className="py-2.5 flex items-start gap-2.5 group">
                    <button
                      onClick={() => moveTaskStatus(task.id, 'completed')}
                      title="Mark completed"
                      className="mt-0.5 w-4 h-4 rounded border border-[var(--border-strong)] hover:border-emerald-400 hover:bg-emerald-500/15 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <Check className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-emerald-400" />
                    </button>
                    <div
                      onClick={() => {
                        setEditingTask(task);
                        setTaskModalOpen(true);
                      }}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">{task.code}</span>
                        <span className={`text-[10px] font-medium ${pMeta.color}`}>{pMeta.label}</span>
                      </div>
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate mt-0.5 group-hover:text-[var(--accent-text)] transition-colors">
                        {task.title}
                      </p>
                      <div className="flex items-center justify-between mt-1 text-[11px]">
                        <span className={overdue ? 'text-rose-400 font-medium' : 'text-[var(--text-muted)]'}>
                          {overdue ? 'Overdue · ' : 'Due '}
                          {formatShortDate(task.dueDate)}
                        </span>
                        {assignee && <span className="text-[var(--text-muted)] truncate">{assignee.name}</span>}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        {/* Recent Activity */}
        <Panel className="lg:col-span-4 p-4 md:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[var(--text-muted)]" />
              <h2 className="text-sm font-semibold">Recent Activity</h2>
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">Live stream</span>
          </div>
          <div className="space-y-3">
            {state.activities.slice(0, 7).map((act) => {
              const actor = state.team.find((m) => m.id === act.actorId);
              return (
                <div key={act.id} className="flex items-start gap-2.5">
                  <Avatar
                    name={actor?.name ?? 'System'}
                    color={actor?.avatarColor ?? '#6366f1'}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      <span className="font-medium text-[var(--text-primary)]">{actor?.name ?? 'Team'}</span>{' '}
                      {act.action}{' '}
                      <span className="font-medium text-[var(--text-primary)]">{act.target}</span>
                    </p>
                    <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                      {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <ProjectModal open={projectModalOpen} onClose={() => setProjectModalOpen(false)} />
      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        editingTask={editingTask}
      />
    </div>
  );
};
