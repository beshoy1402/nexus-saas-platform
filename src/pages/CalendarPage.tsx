import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Clock, Trash2, CheckSquare } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { CalendarEvent, Task } from '../types/nexus';
import { Button, FieldLabel, inputClass, Modal, Panel, textareaClass } from '../components/ui/Primitives';
import { TaskModal } from '../components/modals/TaskModal';
import { formatShortDate } from '../utils/formatters';

const EVENT_TYPE_STYLES: Record<CalendarEvent['type'], string> = {
  milestone: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  release: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  review: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  sprint: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
};

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarPage: React.FC = () => {
  const { state, addCalendarEvent, deleteCalendarEvent } = useNexus();

  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1)); // Dec 2026
  const [selectedDate, setSelectedDate] = useState('2026-12-12');
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Event form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('2026-12-12');
  const [evtTime, setEvtTime] = useState('10:00');
  const [evtType, setEvtType] = useState<CalendarEvent['type']>('milestone');
  const [evtProjectId, setEvtProjectId] = useState(state.projects[0]?.id ?? '');
  const [evtNotes, setEvtNotes] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: { dateKey: string; day: number; inMonth: boolean }[] = [];

    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, d);
      cells.push({
        dateKey: toDateKey(prevDate.getFullYear(), prevDate.getMonth(), d),
        day: d,
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateKey: toDateKey(year, month, d),
        day: d,
        inMonth: true,
      });
    }

    while (cells.length < 42) {
      const d = cells.length - (firstDayWeekday + daysInMonth) + 1;
      const nextDate = new Date(year, month + 1, d);
      cells.push({
        dateKey: toDateKey(nextDate.getFullYear(), nextDate.getMonth(), d),
        day: d,
        inMonth: false,
      });
    }

    return cells;
  }, [year, month]);

  const selectedEvents = state.events.filter((e) => e.date === selectedDate);
  const selectedTasks = state.tasks.filter((t) => t.dueDate === selectedDate);

  const openNewEvent = (dateStr?: string) => {
    setEvtTitle('');
    setEvtDate(dateStr ?? selectedDate);
    setEvtTime('10:00');
    setEvtType('milestone');
    setEvtProjectId(state.projects[0]?.id ?? '');
    setEvtNotes('');
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    addCalendarEvent({
      title: evtTitle.trim(),
      date: evtDate,
      time: evtTime,
      type: evtType,
      projectId: evtProjectId || undefined,
      attendeeIds: [state.profile.id],
      notes: evtNotes.trim() || undefined,
    });
    setSelectedDate(evtDate);
    setEventModalOpen(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Month Grid */}
      <Panel className="xl:col-span-8 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight">{monthLabel}</h2>
            <div className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <button
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                aria-label="Previous month"
                className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setCursor(new Date(2026, 11, 1));
                  setSelectedDate('2026-12-12');
                }}
                className="px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-hover)] border-x border-[var(--border-hairline)] cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                aria-label="Next month"
                className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="xs" onClick={() => openNewEvent(selectedDate)}>
              <Plus className="w-3.5 h-3.5" />
              Add Event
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
              Schedule Task
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-t border-l border-[var(--border-hairline)] rounded-md overflow-hidden">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div
              key={d}
              className="py-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] bg-[var(--bg-elevated)] border-r border-b border-[var(--border-hairline)] text-center"
            >
              {d}
            </div>
          ))}

          {calendarCells.map((cell) => {
            const dayEvents = state.events.filter((e) => e.date === cell.dateKey);
            const dayTasks = state.tasks.filter((t) => t.dueDate === cell.dateKey);
            const isSelected = selectedDate === cell.dateKey;
            const isToday = cell.dateKey === '2026-12-12';

            return (
              <button
                key={cell.dateKey}
                onClick={() => setSelectedDate(cell.dateKey)}
                className={`min-h-[84px] md:min-h-[98px] p-1.5 text-left border-r border-b border-[var(--border-hairline)] transition-colors flex flex-col gap-1 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent-soft)]/45 ring-1 ring-inset ring-[var(--accent)]'
                    : cell.inMonth
                      ? 'bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)]'
                      : 'bg-[var(--bg-canvas)]/60 opacity-50 hover:opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[11px] font-mono w-5 h-5 rounded flex items-center justify-center ${
                      isToday ? 'bg-[var(--accent)] text-white font-semibold' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {dayEvents.length + dayTasks.length > 0 && (
                    <span className="text-[9px] font-mono text-[var(--text-muted)]">
                      {dayEvents.length + dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 overflow-hidden">
                  {dayEvents.slice(0, 2).map((evt) => (
                    <div
                      key={evt.id}
                      className={`px-1 py-0.5 rounded text-[9px] font-medium truncate border ${EVENT_TYPE_STYLES[evt.type]}`}
                    >
                      {evt.title}
                    </div>
                  ))}
                  {dayTasks.slice(0, 2 - Math.min(2, dayEvents.length)).map((t) => (
                    <div
                      key={t.id}
                      className="px-1 py-0.5 rounded text-[9px] truncate bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    >
                      {t.code} {t.title}
                    </div>
                  ))}
                  {dayEvents.length + dayTasks.length > 2 && (
                    <p className="text-[9px] text-[var(--text-muted)] pl-1">
                      +{dayEvents.length + dayTasks.length - 2} more
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Selected Day Agenda Inspector */}
      <Panel className="xl:col-span-4 p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-[11px] font-mono uppercase text-[var(--text-muted)]">Selected Date</p>
            <h3 className="text-sm font-semibold mt-0.5">{formatShortDate(selectedDate)} ({selectedDate})</h3>
          </div>
          <Button variant="secondary" size="xs" onClick={() => openNewEvent(selectedDate)}>
            <Plus className="w-3.5 h-3.5" />
            Event
          </Button>
        </div>

        <div className="space-y-3">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Scheduled Events ({selectedEvents.length})
          </h4>
          {selectedEvents.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3 px-3 rounded-md border border-dashed border-[var(--border-hairline)]">
              No milestones or meetings scheduled.
            </p>
          ) : (
            selectedEvents.map((evt) => (
              <div
                key={evt.id}
                className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium capitalize border ${EVENT_TYPE_STYLES[evt.type]}`}
                  >
                    {evt.type}
                  </span>
                  <button
                    onClick={() => deleteCalendarEvent(evt.id)}
                    aria-label="Delete event"
                    className="p-1 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{evt.title}</p>
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 font-mono">
                  <Clock className="w-3 h-3" />
                  {evt.time}
                </p>
                {evt.notes && <p className="text-[11px] text-[var(--text-secondary)]">{evt.notes}</p>}
              </div>
            ))
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Task Deadlines ({selectedTasks.length})
            </h4>
            <button
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              className="text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              + Add Task
            </button>
          </div>
          {selectedTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3 px-3 rounded-md border border-dashed border-[var(--border-hairline)]">
              No task deadlines on this day.
            </p>
          ) : (
            selectedTasks.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setEditingTask(t);
                  setTaskModalOpen(true);
                }}
                className="w-full text-left p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">{t.code}</span>
                  <p className="text-xs font-medium truncate">{t.title}</p>
                </div>
                <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
              </button>
            ))
          )}
        </div>
      </Panel>

      {/* Add Event Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title="Schedule Calendar Event"
        subtitle="Add a sprint ceremony, release window, or architecture review."
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <FieldLabel>Event Title</FieldLabel>
            <input
              required
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="e.g., Q4 Security Audit Sign-Off"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Date</FieldLabel>
              <input type="date" value={evtDate} onChange={(e) => setEvtDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel>Time</FieldLabel>
              <input type="time" value={evtTime} onChange={(e) => setEvtTime(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Event Type</FieldLabel>
              <select
                value={evtType}
                onChange={(e) => setEvtType(e.target.value as CalendarEvent['type'])}
                className={inputClass}
              >
                <option value="milestone">Milestone</option>
                <option value="release">Release</option>
                <option value="review">Review</option>
                <option value="sprint">Sprint</option>
              </select>
            </div>
            <div>
              <FieldLabel>Linked Project</FieldLabel>
              <select value={evtProjectId} onChange={(e) => setEvtProjectId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel>Notes</FieldLabel>
            <textarea rows={2} value={evtNotes} onChange={(e) => setEvtNotes(e.target.value)} className={textareaClass} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="ghost" onClick={() => setEventModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Schedule Event
            </Button>
          </div>
        </form>
      </Modal>

      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        editingTask={editingTask}
        defaultDueDate={selectedDate}
      />
    </div>
  );
};
