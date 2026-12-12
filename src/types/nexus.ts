export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'completed';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type ProjectStatus = 'active' | 'at_risk' | 'planned' | 'completed';

export type MemberAvailability = 'online' | 'focus' | 'meeting' | 'offline';

export type ThemeMode = 'dark' | 'light';

export type AccentPreset = 'indigo' | 'emerald' | 'sky' | 'amber';

export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  status: ProjectStatus;
  leadId: string;
  memberIds: string[];
  dueDate: string; // YYYY-MM-DD
  budget: number;
  spent: number;
  revenueImpact: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  code: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string;
  assigneeId: string;
  dueDate: string; // YYYY-MM-DD
  labels: string[];
  estimateHours: number;
  order: number;
  createdAt: string;
  completedAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: 'Engineering' | 'Design' | 'Product' | 'Infrastructure' | 'Operations';
  availability: MemberAvailability;
  avatarColor: string;
  capacityHours: number;
  location: string;
  joinedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  type: 'milestone' | 'sprint' | 'review' | 'release';
  projectId?: string;
  attendeeIds: string[];
  notes?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'task' | 'mention' | 'system' | 'project';
  read: boolean;
  timestamp: string;
  actorId?: string;
  link?: string;
}

export interface ActivityItem {
  id: string;
  actorId: string;
  action: string;
  target: string;
  category: 'task' | 'project' | 'team' | 'profile' | 'calendar';
  timestamp: string;
}

export interface RevenueSeriesPoint {
  month: string;
  mrr: number;
  arrRunRate: number;
  target: number;
}

export interface WorkspaceSettings {
  workspaceName: string;
  workspaceSlug: string;
  theme: ThemeMode;
  accent: AccentPreset;
  compactMode: boolean;
  reducedMotion: boolean;
  defaultTaskView: 'kanban' | 'list';
  autoArchiveCompleted: boolean;
  notifications: {
    emailDigest: boolean;
    inAppAlerts: boolean;
    taskAssignments: boolean;
    dueReminders: boolean;
    weeklyAnalytics: boolean;
  };
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  timezone: string;
  avatarColor: string;
  skills: string[];
  weeklyGoalTasks: number;
}

export interface NexusState {
  version: number;
  projects: Project[];
  tasks: Task[];
  team: TeamMember[];
  events: CalendarEvent[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
  revenueSeries: RevenueSeriesPoint[];
  settings: WorkspaceSettings;
  profile: UserProfile;
}
