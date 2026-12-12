import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  BarChart3,
  CalendarDays,
  Bell,
  Settings,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  Sun,
  Moon,
  Menu,
  X,
  CheckCheck,
  Sparkles,
} from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { Avatar, Button, ToastViewport } from '../ui/Primitives';
import { CommandPalette } from '../modals/CommandPalette';
import { TaskModal } from '../modals/TaskModal';
import { ProjectModal } from '../modals/ProjectModal';
import { formatRelativeTime } from '../../utils/formatters';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    toasts,
    dismissToast,
    setCommandPaletteOpen,
    toggleTheme,
    markNotificationRead,
    markAllNotificationsRead,
  } = useNexus();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [quickProjectOpen, setQuickProjectOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const activeTaskCount = state.tasks.filter((t) => t.status !== 'completed').length;

  const primaryNav: NavEntry[] = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare, badge: activeTaskCount },
    { to: '/team', label: 'Team', icon: Users },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  ];

  const systemNav: NavEntry[] = [
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount > 0 ? unreadCount : undefined },
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const pageTitles: Record<string, { title: string; subtitle: string }> = {
    '/': { title: 'Overview', subtitle: 'Workspace telemetry & execution health' },
    '/projects': { title: 'Projects', subtitle: 'Portfolio initiatives, budgets, and delivery milestones' },
    '/tasks': { title: 'Tasks & Board', subtitle: 'Interactive Kanban pipeline and backlog triage' },
    '/team': { title: 'Team', subtitle: 'Capacity, availability, and workload balance' },
    '/analytics': { title: 'Analytics', subtitle: 'Live velocity, throughput, and completion rates' },
    '/calendar': { title: 'Calendar', subtitle: 'Release milestones, sprint dates, and task deadlines' },
    '/notifications': { title: 'Notifications', subtitle: 'Real-time mentions, reviews, and system events' },
    '/settings': { title: 'Settings', subtitle: 'Appearance, preferences, and demo workspace data' },
    '/profile': { title: 'User Profile', subtitle: 'Account identity, personal metrics, and active sessions' },
  };

  const currentMeta = pageTitles[location.pathname] ?? { title: 'NEXUS', subtitle: 'Workspace' };

  const renderNavLink = (item: NavEntry, isCollapsed: boolean, onClick?: () => void) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.to;

    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClick}
        title={isCollapsed ? item.label : undefined}
        className={`group relative flex items-center ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
        } h-8.5 rounded-md text-[13px] font-medium transition-colors duration-150 ${
          isActive
            ? 'text-[var(--text-primary)] bg-[var(--bg-active)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-indicator"
            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
            className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[var(--accent)]"
          />
        )}
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
            }`}
          />
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </span>
        {!isCollapsed && item.badge !== undefined && (
          <span
            className={`px-1.5 py-0.5 text-[10px] font-mono rounded tabular-nums ${
              item.to === '/notifications' && item.badge > 0
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 64 : 236 }}
        transition={{ duration: state.settings.reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="hidden md:flex flex-col shrink-0 sticky top-0 h-screen border-r border-[var(--border-hairline)] bg-[var(--bg-panel)] select-none z-30 overflow-hidden"
      >
        {/* Brand Header */}
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
          } h-14 border-b border-[var(--border-hairline)] shrink-0`}
        >
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="w-7 h-7 rounded-md bg-[var(--accent)] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
              <span className="font-mono text-xs font-bold text-white tracking-tighter">NX</span>
            </div>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                    NEXUS
                  </span>
                  <span className="text-[9px] font-mono uppercase px-1 py-0.2 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent)]/20">
                    DEMO
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{state.settings.workspaceName}</p>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapse Expand Button when collapsed */}
        {collapsed && (
          <div className="flex justify-center pt-2.5">
            <button
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Search Trigger */}
        <div className="px-2.5 pt-3 pb-1">
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
            } h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-xs text-[var(--text-muted)] transition-colors cursor-pointer`}
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              {!collapsed && <span>Search...</span>}
            </span>
            {!collapsed && (
              <kbd className="text-[10px] font-mono px-1 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-hairline)]">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5">
          <div>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Workspace
              </p>
            )}
            <div className="space-y-0.5">{primaryNav.map((item) => renderNavLink(item, collapsed))}</div>
          </div>

          <div>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Account
              </p>
            )}
            <div className="space-y-0.5">{systemNav.map((item) => renderNavLink(item, collapsed))}</div>
          </div>
        </nav>

        {/* Bottom User Card */}
        <div className="p-2.5 border-t border-[var(--border-hairline)]">
          <button
            onClick={() => navigate('/profile')}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center' : 'gap-2.5 px-2 py-1.5'
            } rounded-md hover:bg-[var(--bg-hover)] transition-colors text-left cursor-pointer`}
          >
            <Avatar
              name={state.profile.name}
              color={state.profile.avatarColor}
              size="md"
              statusDot="bg-emerald-400"
            />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--text-primary)] truncate">{state.profile.name}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{state.profile.role}</p>
              </div>
            )}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-panel)] border-r border-[var(--border-strong)] flex flex-col"
            >
              <div className="flex items-center justify-between px-4 h-14 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-[var(--accent)] flex items-center justify-center">
                    <span className="font-mono text-xs font-bold text-white">NX</span>
                  </div>
                  <div>
                    <span className="text-sm font-semibold">NEXUS</span>
                    <span className="ml-1.5 text-[9px] font-mono uppercase px-1 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      DEMO
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                <div>
                  <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Workspace
                  </p>
                  <div className="space-y-1">
                    {primaryNav.map((item) =>
                      renderNavLink(item, false, () => setMobileDrawerOpen(false))
                    )}
                  </div>
                </div>
                <div>
                  <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Account
                  </p>
                  <div className="space-y-1">
                    {systemNav.map((item) =>
                      renderNavLink(item, false, () => setMobileDrawerOpen(false))
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={state.profile.name} color={state.profile.avatarColor} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{state.profile.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{state.profile.role}</p>
                  </div>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-14 border-b border-[var(--border-hairline)] bg-[var(--glass-bg)] backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm md:text-[15px] font-semibold text-[var(--text-primary)] truncate">
                  {currentMeta.title}
                </h1>
                <span className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <Sparkles className="w-2.5 h-2.5 text-[var(--accent-text)]" />
                  Demo Data
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[var(--text-muted)] truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-xs text-[var(--text-muted)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Quick Jump</span>
              <kbd className="text-[10px] font-mono px-1 rounded bg-[var(--bg-panel)] border border-[var(--border-hairline)]">
                ⌘K
              </kbd>
            </button>

            <Button variant="primary" size="sm" onClick={() => setQuickTaskOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Task</span>
            </Button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="w-8 h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {state.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Bell + Popover */}
            <div className="relative">
              <button
                onClick={() => setNotifPopoverOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                className="relative w-8 h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifPopoverOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifPopoverOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-80 sm:w-96 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-[var(--shadow-elevated)] z-40 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-hairline)]">
                        <span className="text-xs font-semibold">Notifications ({unreadCount} unread)</span>
                        <button
                          onClick={() => markAllNotificationsRead()}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3 h-3" />
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                        {state.notifications.slice(0, 5).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id, true);
                              if (n.link) navigate(n.link);
                              setNotifPopoverOpen(false);
                            }}
                            className={`px-3.5 py-2.5 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ${
                              !n.read ? 'bg-[var(--accent-soft)]/30' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-medium text-[var(--text-primary)]">{n.title}</p>
                              {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-[var(--text-muted)] mt-1 font-mono">
                              {formatRelativeTime(n.timestamp)}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="px-3.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex justify-between items-center">
                        <button
                          onClick={() => {
                            setNotifPopoverOpen(false);
                            navigate('/notifications');
                          }}
                          className="text-xs text-[var(--accent-text)] font-medium hover:underline cursor-pointer"
                        >
                          Open Notification Center
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => navigate('/profile')}
              aria-label="Open user profile"
              className="hidden sm:flex items-center cursor-pointer"
            >
              <Avatar name={state.profile.name} color={state.profile.avatarColor} size="md" />
            </button>
          </div>
        </header>

        {/* Page Main Body with subtle page transition */}
        <main className={`flex-1 ${state.settings.compactMode ? 'p-3 md:p-4' : 'p-4 md:p-6'} pb-20 md:pb-8`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={state.settings.reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={state.settings.reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[1480px] mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Dedicated Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-[var(--border-hairline)] bg-[var(--glass-bg)] backdrop-blur-lg flex items-center justify-around px-1">
        {[
          { to: '/', label: 'Overview', icon: LayoutDashboard },
          { to: '/projects', label: 'Projects', icon: FolderKanban },
          { to: '/tasks', label: 'Tasks', icon: CheckSquare },
          { to: '/analytics', label: 'Analytics', icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium ${
                active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium text-[var(--text-muted)]"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Global Command Palette + Quick Modals + Toasts */}
      <CommandPalette
        onQuickCreateTask={() => setQuickTaskOpen(true)}
        onQuickCreateProject={() => setQuickProjectOpen(true)}
      />
      <TaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} />
      <ProjectModal open={quickProjectOpen} onClose={() => setQuickProjectOpen(false)} />
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
