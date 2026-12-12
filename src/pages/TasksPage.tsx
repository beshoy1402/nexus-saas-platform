import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  Search,
  Columns3,
  List,
  Calendar,
  GripVertical,
  ArrowUpDown,
  Clock,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Task, TaskPriority, TaskStatus } from '../types/nexus';
import { PRIORITY_META, TASK_COLUMNS, formatShortDate, isOverdue } from '../utils/formatters';
import { Avatar, Button, Panel } from '../components/ui/Primitives';
import { TaskModal } from '../components/modals/TaskModal';

type TaskSortKey = 'order' | 'priority' | 'dueDate' | 'title';

interface TaskCardProps {
  task: Task;
  isOverlay?: boolean;
  onSelect: (task: Task) => void;
}

const TaskCardContent: React.FC<TaskCardProps> = ({ task, isOverlay, onSelect }) => {
  const { state } = useNexus();
  const project = state.projects.find((p) => p.id === task.projectId);
  const assignee = state.team.find((m) => m.id === task.assigneeId);
  const pMeta = PRIORITY_META[task.priority];
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      onClick={() => !isOverlay && onSelect(task)}
      className={`rounded-md border p-3 transition-all select-none ${
        isOverlay
          ? 'border-[var(--accent)] bg-[var(--bg-panel)] shadow-[var(--shadow-elevated)] rotate-[1deg] scale-[1.02]'
          : 'border-[var(--border-hairline)] bg-[var(--bg-panel)] hover:border-[var(--border-strong)] cursor-pointer'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical className="w-3 h-3 text-[var(--text-muted)] shrink-0 opacity-60" />
          <span className="font-mono text-[10px] text-[var(--text-muted)]">{task.code}</span>
          {project && (
            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
              {project.key}
            </span>
          )}
        </div>
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${pMeta.bg} ${pMeta.color} ${pMeta.border}`}
        >
          {pMeta.label}
        </span>
      </div>

      <h4 className="mt-2 text-xs font-medium text-[var(--text-primary)] leading-snug line-clamp-2">
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5">
          {task.labels.slice(0, 3).map((lbl) => (
            <span
              key={lbl}
              className="px-1.5 py-0.5 rounded text-[10px] bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
            >
              {lbl}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 ${overdue ? 'text-rose-400 font-medium' : 'text-[var(--text-muted)]'}`}>
            <Calendar className="w-3 h-3" />
            {formatShortDate(task.dueDate)}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[var(--text-muted)] font-mono text-[10px]">
            <Clock className="w-3 h-3" />
            {task.estimateHours}h
          </span>
        </div>
        {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />}
      </div>
    </div>
  );
};

const SortableTaskCard: React.FC<{ task: Task; onSelect: (task: Task) => void }> = ({ task, onSelect }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCardContent task={task} onSelect={onSelect} />
    </div>
  );
};

const KanbanColumn: React.FC<{
  column: (typeof TASK_COLUMNS)[number];
  tasks: Task[];
  onAddTask: (status: TaskStatus) => void;
  onSelectTask: (task: Task) => void;
}> = ({ column, tasks, onAddTask, onSelectTask }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', status: column.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-lg border transition-colors min-w-[276px] w-[276px] xl:flex-1 xl:min-w-[240px] xl:w-auto max-h-[calc(100vh-220px)] ${
        isOver
          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/25'
          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/65'
      }`}
    >
      <div className="px-3 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: column.dotColor }} />
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">{column.label}</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[var(--bg-panel)] border border-[var(--border-hairline)] text-[var(--text-muted)] tabular-nums">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          aria-label={`Add task to ${column.label}`}
          className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 min-h-[140px]">
          {tasks.length === 0 ? (
            <div className="h-24 rounded-md border border-dashed border-[var(--border-hairline)] flex items-center justify-center text-[11px] text-[var(--text-muted)]">
              Drop tasks here
            </div>
          ) : (
            tasks.map((task) => <SortableTaskCard key={task.id} task={task} onSelect={onSelectTask} />)
          )}
        </div>
      </SortableContext>
    </div>
  );
};

export const TasksPage: React.FC = () => {
  const { state, moveTaskStatus, reorderTasksInColumn, updateTask } = useNexus();
  const [searchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>(state.settings.defaultTaskView);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<TaskSortKey>('order');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);

  useEffect(() => {
    const param = searchParams.get('search');
    if (param !== null) setSearch(param);
  }, [searchParams]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
      if (assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.labels.some((l) => l.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
        case 'dueDate':
          return a.dueDate.localeCompare(b.dueDate);
        case 'title':
          return a.title.localeCompare(b.title);
        case 'order':
        default:
          return a.order - b.order;
      }
    });

    return list;
  }, [state.tasks, search, priorityFilter, projectFilter, assigneeFilter, sortBy]);

  const tasksByColumn = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      review: [],
      completed: [],
    };
    filteredTasks.forEach((t) => {
      map[t.status].push(t);
    });
    return map;
  }, [filteredTasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const t = state.tasks.find((item) => item.id === event.active.id);
    if (t) setActiveDragTask(t);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    const activeTask = state.tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    const isColumn = TASK_COLUMNS.some((c) => c.id === overId);
    if (isColumn) {
      const targetCol = overId as TaskStatus;
      if (activeTask.status !== targetCol) {
        moveTaskStatus(activeId, targetCol);
      }
      return;
    }

    const overTask = state.tasks.find((t) => t.id === overId);
    if (overTask && activeTask.status !== overTask.status) {
      moveTaskStatus(activeId, overTask.status, overTask.order);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeTask = state.tasks.find((t) => t.id === activeId);
    const overTask = state.tasks.find((t) => t.id === overId);

    if (activeTask && overTask && activeTask.status === overTask.status) {
      const colList = state.tasks
        .filter((t) => t.status === activeTask.status)
        .sort((a, b) => a.order - b.order);
      const oldIdx = colList.findIndex((t) => t.id === activeId);
      const newIdx = colList.findIndex((t) => t.id === overId);
      if (oldIdx !== -1 && newIdx !== -1) {
        const reordered = arrayMove(colList, oldIdx, newIdx).map((t) => t.id);
        reorderTasksInColumn(activeTask.status, reordered);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter & View Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial sm:w-60">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search NX code, title, labels..."
              className="w-full h-8 pl-8 pr-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="all">All Projects</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            aria-label="Filter by priority"
            className="h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter by assignee"
            className="h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="all">All Assignees</option>
            {state.team.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TaskSortKey)}
              className="bg-transparent text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <option value="order">Sort: Board Order</option>
              <option value="priority">Sort: Priority</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="title">Sort: Title</option>
            </select>
          </div>

          <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-0.5">
            <button
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingTask(null);
              setDefaultStatus('todo');
              setModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'kanban' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 overflow-x-auto pb-2 items-stretch">
            {TASK_COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                column={col}
                tasks={tasksByColumn[col.id]}
                onAddTask={(st) => {
                  setEditingTask(null);
                  setDefaultStatus(st);
                  setModalOpen(true);
                }}
                onSelectTask={(t) => {
                  setEditingTask(t);
                  setModalOpen(true);
                }}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDragTask ? <TaskCardContent task={activeDragTask} isOverlay onSelect={() => {}} /> : null}
          </DragOverlay>
        </DndContext>
      ) : (
        /* Linear-Style List View */
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-3">Title & Labels</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Assignee</th>
                  <th className="py-2.5 px-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[var(--text-muted)]">
                      No tasks match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const project = state.projects.find((p) => p.id === task.projectId);
                    const assignee = state.team.find((m) => m.id === task.assigneeId);
                    const pMeta = PRIORITY_META[task.priority];
                    const overdue = isOverdue(task.dueDate, task.status);

                    return (
                      <tr key={task.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                        <td className="py-2.5 px-4 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                          {task.code}
                        </td>
                        <td className="py-2.5 px-3 min-w-[260px]">
                          <button
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                            className="text-left group cursor-pointer"
                          >
                            <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              {project && (
                                <span className="font-mono text-[10px] px-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                                  {project.key}
                                </span>
                              )}
                              {task.labels.map((lbl) => (
                                <span
                                  key={lbl}
                                  className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                                >
                                  {lbl}
                                </span>
                              ))}
                            </div>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <select
                            value={task.status}
                            onChange={(e) => moveTaskStatus(task.id, e.target.value as TaskStatus)}
                            className="h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] text-[var(--text-primary)] focus:outline-none cursor-pointer"
                          >
                            {TASK_COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <select
                            value={task.priority}
                            onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
                            className={`h-7 px-2 rounded border text-[11px] font-medium focus:outline-none cursor-pointer ${pMeta.bg} ${pMeta.color} ${pMeta.border}`}
                          >
                            <option value="urgent">Urgent</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {assignee && (
                            <div className="flex items-center gap-2">
                              <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />
                              <span className="text-[var(--text-secondary)]">{assignee.name}</span>
                            </div>
                          )}
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap font-mono text-[11px] ${
                            overdue ? 'text-rose-400 font-medium' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {formatShortDate(task.dueDate)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        editingTask={editingTask}
        defaultStatus={defaultStatus}
      />
    </div>
  );
};
