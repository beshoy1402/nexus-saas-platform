import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  BarChart3,
  CalendarDays,
  Bell,
  Settings,
  User,
  Sun,
  Moon,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { useNexus } from '../../context/NexusContext';

interface CommandPaletteProps {
  onQuickCreateTask: () => void;
  onQuickCreateProject: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  onQuickCreateTask,
  onQuickCreateProject,
}) => {
  const { state, commandPaletteOpen, setCommandPaletteOpen, toggleTheme } = useNexus();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (commandPaletteOpen) setQuery('');
  }, [commandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const navItems = useMemo(
    () => [
      { label: 'Overview Dashboard', path: '/', icon: LayoutDashboard },
      { label: 'Projects', path: '/projects', icon: FolderKanban },
      { label: 'Tasks & Kanban Board', path: '/tasks', icon: CheckSquare },
      { label: 'Team Management', path: '/team', icon: Users },
      { label: 'Analytics & Telemetry', path: '/analytics', icon: BarChart3 },
      { label: 'Calendar & Milestones', path: '/calendar', icon: CalendarDays },
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Workspace Settings', path: '/settings', icon: Settings },
      { label: 'User Profile', path: '/profile', icon: User },
    ],
    []
  );

  const q = query.trim().toLowerCase();

  const matchedNav = navItems.filter((item) => item.label.toLowerCase().includes(q));
  const matchedProjects = state.projects
    .filter((p) => p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q))
    .slice(0, 4);
  const matchedTasks = state.tasks
    .filter((t) => t.title.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))
    .slice(0, 5);

  const go = (path: string) => {
    navigate(path);
    setCommandPaletteOpen(false);
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl rounded-lg border border-[var(--border-strong)] bg-[var(--glass-bg)] backdrop-blur-xl shadow-[var(--shadow-elevated)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--border-hairline)]">
              <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search commands, projects, tasks, or pages..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded border border-[var(--border-hairline)] text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[58vh] overflow-y-auto p-2 space-y-3">
              {/* Quick Actions */}
              <div>
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Quick Actions
                </p>
                <div className="space-y-0.5">
                  <button
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      onQuickCreateTask();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Plus className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Create new task
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">Action</span>
                  </button>
                  <button
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      onQuickCreateProject();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <FolderKanban className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Create new project
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">Action</span>
                  </button>
                  <button
                    onClick={() => {
                      toggleTheme();
                      setCommandPaletteOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {state.settings.theme === 'dark' ? (
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                      Switch to {state.settings.theme === 'dark' ? 'Light' : 'Dark'} mode
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">Theme</span>
                  </button>
                </div>
              </div>

              {matchedProjects.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Projects
                  </p>
                  {matchedProjects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => go(`/projects?highlight=${p.id}`)}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          {p.key}
                        </span>
                        <span className="truncate">{p.name}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {matchedTasks.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Tasks
                  </p>
                  {matchedTasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => go(`/tasks?search=${encodeURIComponent(t.code)}`)}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">{t.code}</span>
                        <span className="truncate">{t.title}</span>
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] capitalize shrink-0 ml-2">
                        {t.status.replace('_', ' ')}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedNav.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Navigation
                  </p>
                  {matchedNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        onClick={() => go(item.path)}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                          {item.label}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
