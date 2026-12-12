import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  Calendar,
  ArrowUpDown,
  FolderKanban,
  CheckCircle2,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Project, ProjectStatus } from '../types/nexus';
import { Avatar, Button, Drawer, Modal, Panel } from '../components/ui/Primitives';
import { PROJECT_STATUS_META, formatCurrency, formatShortDate } from '../utils/formatters';
import { ProjectModal } from '../components/modals/ProjectModal';
import { TaskModal } from '../components/modals/TaskModal';

type SortKey = 'updated' | 'progress' | 'name' | 'dueDate' | 'budget';

export const ProjectsPage: React.FC = () => {
  const { state, deleteProject } = useNexus();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);
  const [inspectProject, setInspectProject] = useState<Project | null>(null);
  const [addTaskForProjectId, setAddTaskForProjectId] = useState<string | null>(null);

  const enrichedProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.projects
      .map((p) => {
        const pTasks = state.tasks.filter((t) => t.projectId === p.id);
        const done = pTasks.filter((t) => t.status === 'completed').length;
        const progress =
          pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : p.status === 'completed' ? 100 : 0;
        const lead = state.team.find((m) => m.id === p.leadId);
        return { project: p, totalTasks: pTasks.length, doneTasks: done, progress, lead };
      })
      .filter(({ project }) => {
        if (statusFilter !== 'all' && project.status !== statusFilter) return false;
        if (!q) return true;
        return (
          project.name.toLowerCase().includes(q) ||
          project.key.toLowerCase().includes(q) ||
          project.description.toLowerCase().includes(q) ||
          project.tags.some((t) => t.toLowerCase().includes(q))
        );
      });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'progress':
          return b.progress - a.progress;
        case 'name':
          return a.project.name.localeCompare(b.project.name);
        case 'dueDate':
          return a.project.dueDate.localeCompare(b.project.dueDate);
        case 'budget':
          return b.project.budget - a.project.budget;
        case 'updated':
        default:
          return b.project.updatedAt.localeCompare(a.project.updatedAt);
      }
    });

    return list;
  }, [state.projects, state.tasks, state.team, search, statusFilter, sortBy]);

  const inspectedTasks = useMemo(() => {
    if (!inspectProject) return [];
    return state.tasks.filter((t) => t.projectId === inspectProject.id);
  }, [inspectProject, state.tasks]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter projects, keys, tags..."
              className="w-full h-8 pl-8 pr-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-0.5 text-xs overflow-x-auto">
            {(['all', 'active', 'at_risk', 'planned', 'completed'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st === 'all' ? 'All' : PROJECT_STATUS_META[st].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-secondary)]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <option value="updated">Sort: Recently Updated</option>
              <option value="progress">Sort: Progress</option>
              <option value="dueDate">Sort: Target Date</option>
              <option value="budget">Sort: Budget</option>
              <option value="name">Sort: Name</option>
            </select>
          </div>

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

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New Project
          </Button>
        </div>
      </div>

      {/* Empty State */}
      {enrichedProjects.length === 0 ? (
        <Panel className="p-12 text-center">
          <FolderKanban className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-sm font-medium">No matching projects</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Adjust your filter criteria or initialize a new project initiative.
          </p>
        </Panel>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrichedProjects.map(({ project, totalTasks, doneTasks, progress, lead }) => {
            const st = PROJECT_STATUS_META[project.status];
            const members = state.team.filter((m) => project.memberIds.includes(m.id));
            return (
              <Panel
                key={project.id}
                className="p-4 flex flex-col justify-between hover:border-[var(--border-strong)] transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                        {project.key}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium border ${st.bg} ${st.text} ${st.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setEditingProject(project);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${project.name}`}
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(project)}
                        aria-label={`Delete ${project.name}`}
                        className="p-1.5 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => setInspectProject(project)}
                    className="mt-3 text-left w-full cursor-pointer"
                  >
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                      {project.name}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  </button>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-[var(--text-muted)]">
                        Completion · {doneTasks}/{totalTasks} tasks
                      </span>
                      <span className="font-mono font-medium tabular-nums">{progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center -space-x-1.5">
                      {members.slice(0, 4).map((m) => (
                        <Avatar key={m.id} name={m.name} color={m.avatarColor} size="sm" />
                      ))}
                      {members.length > 4 && (
                        <span className="w-6 h-6 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[10px] font-mono flex items-center justify-center">
                          +{members.length - 4}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] tabular-nums">
                      <span>{formatCurrency(project.budget)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatShortDate(project.dueDate)}
                      </span>
                    </div>
                  </div>
                  {lead && (
                    <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between">
                      <span>Lead: {lead.name}</span>
                      <button
                        onClick={() => setInspectProject(project)}
                        className="text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        Details →
                      </button>
                    </div>
                  )}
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
                  <th className="py-2.5 px-4">Project</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Lead</th>
                  <th className="py-2.5 px-3">Progress</th>
                  <th className="py-2.5 px-3">Budget</th>
                  <th className="py-2.5 px-3">Due</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                {enrichedProjects.map(({ project, totalTasks, doneTasks, progress, lead }) => {
                  const st = PROJECT_STATUS_META[project.status];
                  return (
                    <tr key={project.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                      <td className="py-3 px-4">
                        <button
                          onClick={() => setInspectProject(project)}
                          className="flex items-center gap-2.5 text-left cursor-pointer group"
                        >
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                            {project.key}
                          </span>
                          <div>
                            <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                              {project.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">{project.description}</p>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] border ${st.bg} ${st.text} ${st.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                        {lead ? lead.name : 'Unassigned'}
                      </td>
                      <td className="py-3 px-3 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div className="h-full bg-[var(--accent)]" style={{ width: `${progress}%` }} />
                          </div>
                          <span className="font-mono text-[11px] tabular-nums">
                            {progress}% ({doneTasks}/{totalTasks})
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatCurrency(project.budget)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[var(--text-muted)]">
                        {formatShortDate(project.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingProject(project);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(project)}
                            className="p-1.5 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Project Modal */}
      <ProjectModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        editingProject={editingProject}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete Project"
        subtitle="This permanently removes the project and its associated tasks from the workspace."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-[var(--text-primary)]">{confirmDelete?.name}</span>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmDelete) {
                  deleteProject(confirmDelete.id);
                  if (inspectProject?.id === confirmDelete.id) setInspectProject(null);
                }
                setConfirmDelete(null);
              }}
            >
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>

      {/* Project Detail Drawer */}
      <Drawer
        open={Boolean(inspectProject)}
        onClose={() => setInspectProject(null)}
        title={inspectProject ? `${inspectProject.key} · ${inspectProject.name}` : ''}
        subtitle={inspectProject?.description}
      >
        {inspectProject && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Budget Spent</p>
                <p className="text-sm font-semibold font-mono mt-1 tabular-nums">
                  {formatCurrency(inspectProject.spent)} / {formatCurrency(inspectProject.budget)}
                </p>
              </div>
              <div className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">ARR Impact</p>
                <p className="text-sm font-semibold font-mono text-emerald-400 mt-1 tabular-nums">
                  +{formatCurrency(inspectProject.revenueImpact)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Project Tasks ({inspectedTasks.length})
                </h3>
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setAddTaskForProjectId(inspectProject.id)}
                >
                  <Plus className="w-3 h-3" />
                  Add Task
                </Button>
              </div>
              <div className="space-y-2">
                {inspectedTasks.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4 text-center border border-dashed border-[var(--border-hairline)] rounded-md">
                    No tasks assigned to this project yet.
                  </p>
                ) : (
                  inspectedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">{t.code}</span>
                          {t.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                        </div>
                        <p className="text-xs font-medium truncate mt-0.5">{t.title}</p>
                      </div>
                      <span className="text-[10px] font-mono capitalize px-1.5 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-hairline)] text-[var(--text-secondary)] shrink-0">
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <TaskModal
        open={Boolean(addTaskForProjectId)}
        onClose={() => setAddTaskForProjectId(null)}
        defaultProjectId={addTaskForProjectId ?? undefined}
      />
    </div>
  );
};
