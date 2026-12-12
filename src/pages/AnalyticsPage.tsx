import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Download, CheckCircle2, Gauge, Layers, Target } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Button, Panel } from '../components/ui/Primitives';
import { PRIORITY_META, TASK_COLUMNS, formatCurrency } from '../utils/formatters';

export const AnalyticsPage: React.FC = () => {
  const { state, pushToast } = useNexus();
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [windowDays, setWindowDays] = useState<'30d' | '90d'>('30d');

  const scopedTasks = useMemo(
    () => (projectFilter === 'all' ? state.tasks : state.tasks.filter((t) => t.projectId === projectFilter)),
    [state.tasks, projectFilter]
  );

  const totalTasks = scopedTasks.length;
  const completedCount = scopedTasks.filter((t) => t.status === 'completed').length;
  const reviewCount = scopedTasks.filter((t) => t.status === 'review').length;
  const completionRate = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const totalEstimatedHours = scopedTasks.reduce((s, t) => s + t.estimateHours, 0);
  const completedHours = scopedTasks
    .filter((t) => t.status === 'completed')
    .reduce((s, t) => s + t.estimateHours, 0);

  // 1. Task Completion Trends (anchored to real task created/completed dates + live totals)
  const completionTrendData = useMemo(() => {
    const buckets =
      windowDays === '30d'
        ? [
            { label: 'Nov W3', start: '2026-11-15', end: '2026-11-21' },
            { label: 'Nov W4', start: '2026-11-22', end: '2026-11-28' },
            { label: 'Dec W1', start: '2026-11-29', end: '2026-12-05' },
            { label: 'Dec W2', start: '2026-12-06', end: '2026-12-31' },
          ]
        : [
            { label: 'Oct', start: '2026-10-01', end: '2026-10-31' },
            { label: 'Nov', start: '2026-11-01', end: '2026-11-30' },
            { label: 'Dec', start: '2026-12-01', end: '2026-12-31' },
          ];

    return buckets.map((b) => {
      const created = scopedTasks.filter((t) => t.createdAt >= b.start && t.createdAt <= b.end).length;
      const completed = scopedTasks.filter(
        (t) => t.status === 'completed' && (t.completedAt ?? t.dueDate) >= b.start && (t.completedAt ?? t.dueDate) <= b.end
      ).length;
      return {
        period: b.label,
        created,
        completed,
      };
    });
  }, [scopedTasks, windowDays]);

  // 2. Project Performance (live completion % & spend ratio)
  const projectPerformanceData = useMemo(() => {
    const projects = projectFilter === 'all' ? state.projects : state.projects.filter((p) => p.id === projectFilter);
    return projects.map((p) => {
      const pTasks = state.tasks.filter((t) => t.projectId === p.id);
      const done = pTasks.filter((t) => t.status === 'completed').length;
      const completionPct =
        pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : p.status === 'completed' ? 100 : 0;
      const budgetPct = p.budget > 0 ? Math.round((p.spent / p.budget) * 100) : 0;
      return {
        key: p.key,
        name: p.name,
        completionPct,
        budgetPct,
        tasksCount: pTasks.length,
        revenueImpact: p.revenueImpact,
      };
    });
  }, [state.projects, state.tasks, projectFilter]);

  // 3. Team Productivity (live completed & active tasks per team member)
  const teamProductivityData = useMemo(() => {
    return state.team.map((m) => {
      const memberTasks = scopedTasks.filter((t) => t.assigneeId === m.id);
      const done = memberTasks.filter((t) => t.status === 'completed').length;
      const active = memberTasks.filter((t) => t.status !== 'completed').length;
      return {
        name: m.name.split(' ')[0],
        completed: done,
        active,
        totalHours: memberTasks.reduce((sum, t) => sum + t.estimateHours, 0),
      };
    });
  }, [state.team, scopedTasks]);

  // 4. Monthly / Stage Activity Breakdown (live task status breakdown per project key)
  const stageActivityData = useMemo(() => {
    return state.projects.map((p) => {
      const pTasks = state.tasks.filter((t) => t.projectId === p.id);
      return {
        key: p.key,
        backlog: pTasks.filter((t) => t.status === 'backlog').length,
        todo: pTasks.filter((t) => t.status === 'todo').length,
        in_progress: pTasks.filter((t) => t.status === 'in_progress').length,
        review: pTasks.filter((t) => t.status === 'review').length,
        completed: pTasks.filter((t) => t.status === 'completed').length,
      };
    });
  }, [state.projects, state.tasks]);

  // 5. Priority / Completion Donut
  const priorityDistributionData = useMemo(() => {
    const colors: Record<string, string> = {
      urgent: '#f43f5e',
      high: '#f59e0b',
      medium: '#38bdf8',
      low: '#64748b',
    };
    return (['urgent', 'high', 'medium', 'low'] as const)
      .map((prio) => ({
        name: PRIORITY_META[prio].label,
        value: scopedTasks.filter((t) => t.priority === prio).length,
        color: colors[prio],
      }))
      .filter((d) => d.value > 0);
  }, [scopedTasks]);

  const handleExportCsv = () => {
    const rows = [
      ['Code', 'Title', 'Status', 'Priority', 'DueDate', 'EstimateHours'],
      ...scopedTasks.map((t) => [t.code, `"${t.title.replace(/"/g, '""')}"`, t.status, t.priority, t.dueDate, String(t.estimateHours)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Analytics CSV exported', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="all">All Projects ({state.projects.length})</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-0.5 text-xs">
            <button
              onClick={() => setWindowDays('30d')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                windowDays === '30d' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setWindowDays('90d')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                windowDays === '90d' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
              }`}
            >
              90 Days
            </button>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={handleExportCsv}>
          <Download className="w-3.5 h-3.5" />
          Export CSV Report
        </Button>
      </div>

      {/* Live Computed KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Completion Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-semibold font-mono tabular-nums mt-2">{completionRate}%</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            {completedCount} of {totalTasks} scoped tasks completed
          </p>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Effort Shipped</span>
            <Gauge className="w-4 h-4 text-[var(--accent-text)]" />
          </div>
          <p className="text-2xl font-semibold font-mono tabular-nums mt-2">{completedHours}h</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Out of {totalEstimatedHours}h estimated scope
          </p>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>In Review Queue</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-semibold font-mono tabular-nums mt-2">{reviewCount}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">Awaiting PR / QA sign-off</p>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Portfolio ARR Impact</span>
            <Target className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-semibold font-mono tabular-nums mt-2">
            {formatCurrency(state.projects.reduce((s, p) => s + p.revenueImpact, 0))}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">Across {state.projects.length} tracked initiatives</p>
        </Panel>
      </div>

      {/* Row 1: Task Completion Trends + Completion Rates by Priority */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-8 p-4 md:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Task Completion Trends</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Created vs completed task velocity computed from current workspace dates
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={completionTrendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#6366f1" strokeWidth={2} fill="url(#createdGrad)" />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#10b981" strokeWidth={2} fill="url(#completedGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="lg:col-span-4 p-4 md:p-5 flex flex-col">
          <div className="mb-2">
            <h2 className="text-sm font-semibold">Priority Distribution</h2>
            <p className="text-xs text-[var(--text-muted)]">Live share of tasks by urgency level</p>
          </div>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityDistributionData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {priorityDistributionData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Row 2: Project Performance + Team Productivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel className="p-4 md:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Project Performance</h2>
            <p className="text-xs text-[var(--text-muted)]">Task completion % vs budget burn % per initiative</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectPerformanceData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="key" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="completionPct" name="Completion %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="budgetPct" name="Budget Burn %" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-4 md:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Team Productivity</h2>
            <p className="text-xs text-[var(--text-muted)]">Completed vs active deliverables per contributor</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamProductivityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" />
                <Bar dataKey="active" name="Active" stackId="a" fill="#818cf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Row 3: Stage / Monthly Activity Matrix */}
      <Panel className="p-4 md:p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold">Portfolio Activity by Kanban Stage</h2>
          <p className="text-xs text-[var(--text-muted)]">Live workflow distribution across every active initiative</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageActivityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
              <XAxis dataKey="key" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {TASK_COLUMNS.map((col) => (
                <Bar key={col.id} dataKey={col.id} name={col.label} stackId="stage" fill={col.dotColor} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
};
