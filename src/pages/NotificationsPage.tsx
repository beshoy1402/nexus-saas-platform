import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Search, Trash2, ExternalLink } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { Avatar, Button, Panel } from '../components/ui/Primitives';
import { formatRelativeTime } from '../utils/formatters';

type FilterTab = 'all' | 'unread' | 'mention' | 'task' | 'project' | 'system';

export const NotificationsPage: React.FC = () => {
  const {
    state,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearReadNotifications,
  } = useNexus();
  const navigate = useNavigate();

  const [tab, setTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.notifications.filter((n) => {
      if (tab === 'unread' && n.read) return false;
      if (tab !== 'all' && tab !== 'unread' && n.category !== tab) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q);
    });
  }, [state.notifications, tab, search]);

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-0.5 text-xs">
          {(
            [
              { id: 'all', label: `All (${state.notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'mention', label: 'Mentions' },
              { id: 'task', label: 'Tasks' },
              { id: 'project', label: 'Projects' },
              { id: 'system', label: 'System' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="xs" onClick={markAllNotificationsRead} disabled={unreadCount === 0}>
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </Button>
          <Button variant="ghost" size="xs" onClick={clearReadNotifications}>
            Clear read
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notification history..."
          className="w-full h-8 pl-8 pr-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
        />
      </div>

      <Panel className="divide-y divide-[var(--border-hairline)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-7 h-7 text-[var(--text-muted)] mx-auto mb-2.5" />
            <p className="text-sm font-medium">Inbox zero</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              No notifications match this filter.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const actor = state.team.find((m) => m.id === item.actorId);
            return (
              <div
                key={item.id}
                className={`p-4 flex items-start justify-between gap-3 transition-colors ${
                  !item.read ? 'bg-[var(--accent-soft)]/20' : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Avatar name={actor?.name ?? 'Nexus'} color={actor?.avatarColor ?? '#6366f1'} size="md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.read && <span className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0" />}
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{item.title}</p>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{item.message}</p>
                    <p className="text-[10px] font-mono text-[var(--text-muted)] mt-1.5">
                      {formatRelativeTime(item.timestamp)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {item.link && (
                    <button
                      onClick={() => {
                        markNotificationRead(item.id, true);
                        navigate(item.link!);
                      }}
                      title="Open related view"
                      className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => markNotificationRead(item.id, !item.read)}
                    title={item.read ? 'Mark as unread' : 'Mark as read'}
                    className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-emerald-400 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteNotification(item.id)}
                    title="Delete notification"
                    className="p-1.5 rounded hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </Panel>
    </div>
  );
};
