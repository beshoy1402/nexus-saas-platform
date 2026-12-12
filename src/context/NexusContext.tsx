import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityItem,
  CalendarEvent,
  NexusState,
  Project,
  Task,
  TaskStatus,
  TeamMember,
  UserProfile,
  WorkspaceSettings,
} from '../types/nexus';
import { DEMO_WORKSPACE_VERSION, INITIAL_DEMO_STATE } from '../data/demoData';

const STORAGE_KEY = 'nexus_workspace_state_v1';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

interface NexusContextValue {
  state: NexusState;
  toasts: ToastItem[];
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Projects
  createProject: (input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  // Tasks
  createTask: (input: Omit<Task, 'id' | 'code' | 'order' | 'createdAt'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  moveTaskStatus: (id: string, newStatus: TaskStatus, targetOrder?: number) => void;
  reorderTasksInColumn: (status: TaskStatus, orderedIds: string[]) => void;
  deleteTask: (id: string) => void;

  // Team
  addTeamMember: (input: Omit<TeamMember, 'id' | 'joinedAt'>) => TeamMember;
  updateTeamMember: (id: string, patch: Partial<TeamMember>) => void;
  removeTeamMember: (id: string) => void;

  // Calendar
  addCalendarEvent: (input: Omit<CalendarEvent, 'id'>) => CalendarEvent;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string, read?: boolean) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearReadNotifications: () => void;

  // Settings & Profile
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  updateNotificationPrefs: (patch: Partial<WorkspaceSettings['notifications']>) => void;
  toggleTheme: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;

  // Data Lifecycle
  resetDemoData: () => void;
  exportWorkspaceJson: () => string;
}

const NexusContext = createContext<NexusContextValue | null>(null);

function loadInitialState(): NexusState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_STATE;
    const parsed = JSON.parse(raw) as NexusState;
    if (!parsed || parsed.version !== DEMO_WORKSPACE_VERSION || !Array.isArray(parsed.tasks)) {
      return INITIAL_DEMO_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const NexusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<NexusState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state]);

  // Apply theme & accent preset to document root
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', state.settings.accent);
  }, [state.settings.theme, state.settings.accent]);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const appendActivity = (
    prev: NexusState,
    action: string,
    target: string,
    category: ActivityItem['category']
  ): ActivityItem[] => {
    const entry: ActivityItem = {
      id: makeId('act'),
      actorId: prev.profile.id,
      action,
      target,
      category,
      timestamp: new Date().toISOString(),
    };
    return [entry, ...prev.activities].slice(0, 30);
  };

  const createProject = useCallback(
    (input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project => {
      const now = new Date().toISOString().slice(0, 10);
      const project: Project = {
        ...input,
        id: makeId('prj'),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        projects: [project, ...prev.projects],
        activities: appendActivity(prev, 'created project', project.name, 'project'),
        notifications: [
          {
            id: makeId('ntf'),
            title: 'New Project Created',
            message: `${project.name} (${project.key}) was initialized in ${prev.settings.workspaceName}.`,
            category: 'project',
            read: false,
            timestamp: new Date().toISOString(),
            actorId: prev.profile.id,
            link: '/projects',
          },
          ...prev.notifications,
        ],
      }));
      pushToast({ title: 'Project created', description: project.name, variant: 'success' });
      return project;
    },
    [pushToast]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        const updatedAt = new Date().toISOString().slice(0, 10);
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt } : p)),
          activities: appendActivity(prev, 'updated project', patch.name ?? target.name, 'project'),
        };
      });
      pushToast({ title: 'Project updated', variant: 'success' });
    },
    [pushToast]
  );

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        return {
          ...prev,
          projects: prev.projects.filter((p) => p.id !== id),
          tasks: prev.tasks.filter((t) => t.projectId !== id),
          events: prev.events.filter((e) => e.projectId !== id),
          activities: appendActivity(prev, 'deleted project', target.name, 'project'),
        };
      });
      pushToast({ title: 'Project removed', description: 'Associated tasks were cleaned up.', variant: 'warning' });
    },
    [pushToast]
  );

  const createTask = useCallback(
    (input: Omit<Task, 'id' | 'code' | 'order' | 'createdAt'>): Task => {
      let createdTask!: Task;
      setState((prev) => {
        const maxNum = prev.tasks.reduce((max, t) => {
          const num = Number(t.code.replace(/\D+/g, '')) || 100;
          return Math.max(max, num);
        }, 100);
        const colTasks = prev.tasks.filter((t) => t.status === input.status);
        const now = new Date().toISOString().slice(0, 10);
        createdTask = {
          ...input,
          id: makeId('tsk'),
          code: `NX-${maxNum + 1}`,
          order: colTasks.length,
          createdAt: now,
          completedAt: input.status === 'completed' ? now : undefined,
        };

        const assignee = prev.team.find((m) => m.id === createdTask.assigneeId);
        const newNotifications =
          prev.settings.notifications.taskAssignments && assignee
            ? [
                {
                  id: makeId('ntf'),
                  title: `Task Assigned: ${createdTask.code}`,
                  message: `${createdTask.title} assigned to ${assignee.name}.`,
                  category: 'task' as const,
                  read: false,
                  timestamp: new Date().toISOString(),
                  actorId: prev.profile.id,
                  link: '/tasks',
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return {
          ...prev,
          tasks: [createdTask, ...prev.tasks],
          activities: appendActivity(prev, 'created task', `${createdTask.code} ${createdTask.title}`, 'task'),
          notifications: newNotifications,
        };
      });
      pushToast({ title: `Task ${createdTask.code} created`, description: createdTask.title, variant: 'success' });
      return createdTask;
    },
    [pushToast]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const nextStatus = patch.status ?? target.status;
        const completedAt =
          nextStatus === 'completed'
            ? target.completedAt ?? new Date().toISOString().slice(0, 10)
            : undefined;
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, completedAt } : t)),
          activities: appendActivity(prev, 'updated task', `${target.code} ${patch.title ?? target.title}`, 'task'),
        };
      });
      pushToast({ title: 'Task updated', variant: 'success' });
    },
    [pushToast]
  );

  const moveTaskStatus = useCallback((id: string, newStatus: TaskStatus, targetOrder?: number) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nowDate = new Date().toISOString().slice(0, 10);
      const colTasks = prev.tasks
        .filter((t) => t.status === newStatus && t.id !== id)
        .sort((a, b) => a.order - b.order);
      const insertAt = targetOrder !== undefined ? Math.max(0, Math.min(targetOrder, colTasks.length)) : colTasks.length;

      const updatedTarget: Task = {
        ...target,
        status: newStatus,
        completedAt: newStatus === 'completed' ? nowDate : undefined,
      };
      colTasks.splice(insertAt, 0, updatedTarget);

      const orderMap = new Map<string, number>();
      colTasks.forEach((t, idx) => orderMap.set(t.id, idx));

      const nextTasks = prev.tasks.map((t) => {
        if (t.id === id) {
          return { ...updatedTarget, order: orderMap.get(id) ?? 0 };
        }
        if (t.status === newStatus) {
          return { ...t, order: orderMap.get(t.id) ?? t.order };
        }
        return t;
      });

      const statusLabels: Record<TaskStatus, string> = {
        backlog: 'Backlog',
        todo: 'To Do',
        in_progress: 'In Progress',
        review: 'Review',
        completed: 'Completed',
      };

      const changedStatus = target.status !== newStatus;
      return {
        ...prev,
        tasks: nextTasks,
        activities: changedStatus
          ? appendActivity(prev, `moved to ${statusLabels[newStatus]}`, `${target.code} ${target.title}`, 'task')
          : prev.activities,
        notifications:
          changedStatus && newStatus === 'completed'
            ? [
                {
                  id: makeId('ntf'),
                  title: `Task Completed: ${target.code}`,
                  message: `"${target.title}" was marked Completed.`,
                  category: 'task',
                  read: false,
                  timestamp: new Date().toISOString(),
                  actorId: prev.profile.id,
                  link: '/tasks',
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      };
    });
  }, []);

  const reorderTasksInColumn = useCallback((status: TaskStatus, orderedIds: string[]) => {
    setState((prev) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.status === status && orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t
        ),
      };
    });
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
          activities: appendActivity(prev, 'deleted task', `${target.code} ${target.title}`, 'task'),
        };
      });
      pushToast({ title: 'Task deleted', variant: 'warning' });
    },
    [pushToast]
  );

  const addTeamMember = useCallback(
    (input: Omit<TeamMember, 'id' | 'joinedAt'>): TeamMember => {
      const member: TeamMember = {
        ...input,
        id: makeId('tm'),
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        team: [...prev.team, member],
        activities: appendActivity(prev, 'invited team member', member.name, 'team'),
      }));
      pushToast({ title: 'Member added', description: `${member.name} joined the workspace.`, variant: 'success' });
      return member;
    },
    [pushToast]
  );

  const updateTeamMember = useCallback(
    (id: string, patch: Partial<TeamMember>) => {
      setState((prev) => ({
        ...prev,
        team: prev.team.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        profile: prev.profile.id === id ? { ...prev.profile, name: patch.name ?? prev.profile.name, role: patch.role ?? prev.profile.role } : prev.profile,
      }));
      pushToast({ title: 'Member updated', variant: 'success' });
    },
    [pushToast]
  );

  const removeTeamMember = useCallback(
    (id: string) => {
      setState((prev) => {
        if (id === prev.profile.id) return prev;
        const target = prev.team.find((m) => m.id === id);
        if (!target) return prev;
        const fallbackId = prev.profile.id;
        return {
          ...prev,
          team: prev.team.filter((m) => m.id !== id),
          tasks: prev.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: fallbackId } : t)),
          projects: prev.projects.map((p) => ({
            ...p,
            leadId: p.leadId === id ? fallbackId : p.leadId,
            memberIds: p.memberIds.filter((mid) => mid !== id),
          })),
          activities: appendActivity(prev, 'removed team member', target.name, 'team'),
        };
      });
      pushToast({ title: 'Member removed', description: 'Assigned tasks were reassigned to you.', variant: 'warning' });
    },
    [pushToast]
  );

  const addCalendarEvent = useCallback(
    (input: Omit<CalendarEvent, 'id'>): CalendarEvent => {
      const evt: CalendarEvent = { ...input, id: makeId('evt') };
      setState((prev) => ({
        ...prev,
        events: [...prev.events, evt],
        activities: appendActivity(prev, 'scheduled event', evt.title, 'calendar'),
      }));
      pushToast({ title: 'Event scheduled', description: evt.title, variant: 'success' });
      return evt;
    },
    [pushToast]
  );

  const updateCalendarEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      pushToast({ title: 'Event updated', variant: 'success' });
    },
    [pushToast]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
      pushToast({ title: 'Event removed', variant: 'warning' });
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((id: string, read = true) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast({ title: 'All notifications marked read' });
  }, [pushToast]);

  const deleteNotification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  }, []);

  const clearReadNotifications = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => !n.read),
    }));
    pushToast({ title: 'Cleared read notifications' });
  }, [pushToast]);

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushToast({ title: 'Settings saved', variant: 'success' });
    },
    [pushToast]
  );

  const updateNotificationPrefs = useCallback(
    (patch: Partial<WorkspaceSettings['notifications']>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          notifications: { ...prev.settings.notifications, ...patch },
        },
      }));
      pushToast({ title: 'Notification preferences updated', variant: 'success' });
    },
    [pushToast]
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
        team: prev.team.map((m) =>
          m.id === prev.profile.id
            ? {
                ...m,
                name: patch.name ?? m.name,
                email: patch.email ?? m.email,
                role: patch.role ?? m.role,
                avatarColor: patch.avatarColor ?? m.avatarColor,
              }
            : m
        ),
        activities: appendActivity(prev, 'updated user profile', patch.name ?? prev.profile.name, 'profile'),
      }));
      pushToast({ title: 'Profile updated', variant: 'success' });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_DEMO_STATE);
    pushToast({ title: 'Demo workspace reset', description: 'Restored baseline demonstration dataset.', variant: 'default' });
  }, [pushToast]);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const value = useMemo<NexusContextValue>(
    () => ({
      state,
      toasts,
      commandPaletteOpen,
      setCommandPaletteOpen,
      pushToast,
      dismissToast,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      moveTaskStatus,
      reorderTasksInColumn,
      deleteTask,
      addTeamMember,
      updateTeamMember,
      removeTeamMember,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearReadNotifications,
      updateSettings,
      updateNotificationPrefs,
      toggleTheme,
      updateProfile,
      resetDemoData,
      exportWorkspaceJson,
    }),
    [
      state,
      toasts,
      commandPaletteOpen,
      pushToast,
      dismissToast,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      moveTaskStatus,
      reorderTasksInColumn,
      deleteTask,
      addTeamMember,
      updateTeamMember,
      removeTeamMember,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearReadNotifications,
      updateSettings,
      updateNotificationPrefs,
      toggleTheme,
      updateProfile,
      resetDemoData,
      exportWorkspaceJson,
    ]
  );

  return <NexusContext.Provider value={value}>{children}</NexusContext.Provider>;
};

export function useNexus(): NexusContextValue {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error('useNexus must be used within NexusProvider');
  return ctx;
}
