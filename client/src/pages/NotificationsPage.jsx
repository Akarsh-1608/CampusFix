import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CircleDot, ExternalLink } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../hooks/useToast';
import {
  listNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
} from '../services/notificationService';
import { formatDateTime } from '../utils/constants';

export function NotificationsPage() {
  const { user } = useAuth();
  const { subscribe } = useSocket();
  const { addToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 15, total: 0, totalPages: 1, unreadCount: 0 });
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const detailBasePath =
    user?.role === 'admin'
      ? '/admin/complaints'
      : user?.role === 'staff'
        ? '/staff/complaints'
        : '/student/complaints';

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listNotificationsRequest({
        page,
        limit: 15,
        unreadOnly: unreadOnly ? 'true' : undefined,
      });
      setNotifications(response.items || []);
      setMeta(
        response.meta || { page: 1, limit: 15, total: 0, totalPages: 1, unreadCount: 0 }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const unsubscribe = subscribe('notification:new', () => {
      loadNotifications();
    });
    return unsubscribe;
  }, [subscribe, loadNotifications]);

  const handleMarkRead = async (notificationId) => {
    try {
      await markNotificationReadRequest(notificationId);
      setNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item))
      );
      setMeta((prev) => ({ ...prev, unreadCount: Math.max(0, (prev.unreadCount || 0) - 1) }));
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Action failed',
        message: err.response?.data?.message || 'Unable to update notification',
      });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsReadRequest();
      addToast({
        type: 'success',
        title: 'All caught up',
        message: 'All notifications marked as read.',
      });
      loadNotifications();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Action failed',
        message: err.response?.data?.message || 'Unable to mark all read',
      });
    }
  };

  return (
    <div className="cf-page-enter mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cf-text">Notifications</h1>
          <p className="mt-1 text-sm text-cf-muted">
            Real-time alerts for ticket assignments, comments, and status updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl border border-cf-border bg-cf-surface p-1">
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setUnreadOnly(false);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !unreadOnly
                  ? 'bg-orange-600 text-white'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setUnreadOnly(true);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                unreadOnly
                  ? 'bg-orange-600 text-white'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              Unread {meta.unreadCount > 0 ? `(${meta.unreadCount})` : ''}
            </button>
          </div>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={!meta.unreadCount}
            className="cf-btn-secondary py-2 text-xs"
          >
            <CheckCheck className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <span>Mark all read</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="cf-card divide-y divide-cf-border">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="p-5 animate-pulse space-y-2">
              <div className="h-4 w-36 sm:w-48 rounded bg-cf-elevated" />
              <div className="h-3.5 w-3/4 rounded bg-cf-elevated" />
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          description={
            unreadOnly
              ? 'You have read all incoming campus maintenance notifications.'
              : 'Updates on complaints you submit or manage will appear here automatically.'
          }
        />
      ) : (
        <div className="cf-card overflow-hidden">
          <div className="divide-y divide-cf-border">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between transition-colors ${
                  !item.isRead ? 'bg-orange-500/[0.04]' : 'hover:bg-cf-elevated/40'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      !item.isRead
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                        : 'bg-cf-elevated text-cf-muted'
                    }`}
                  >
                    <CircleDot className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-cf-text break-words">{item.title}</p>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-orange-600 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-cf-muted break-words">{item.message}</p>
                    <p className="mt-1.5 text-xs text-cf-muted">{formatDateTime(item.createdAt)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 sm:ml-4">
                  {item.complaintId && (
                    <Link
                      to={`${detailBasePath}/${item.complaintId}`}
                      onClick={() => {
                        if (!item.isRead) handleMarkRead(item.id);
                      }}
                      className="cf-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <span>View ticket</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="rounded-xl px-3 py-1.5 text-xs font-medium text-orange-600 hover:bg-orange-500/10 dark:text-orange-400 transition-colors"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
