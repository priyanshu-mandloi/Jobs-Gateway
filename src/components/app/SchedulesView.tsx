import { useEffect, useState, type FormEvent } from 'react';
import { Bell, CheckCheck, Save } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { NotificationRecord, ScheduleRecord } from '../../types/app.ts';
import { formatDateTime } from '../../utils/format.ts';

interface SchedulesViewProps {
  schedule: ScheduleRecord;
  notifications: NotificationRecord[];
  onRefresh: () => Promise<void>;
}

export function SchedulesView({ schedule, notifications, onRefresh }: SchedulesViewProps) {
  const [cronExpression, setCronExpression] = useState(schedule.cronExpression);
  const [timezone, setTimezone] = useState(schedule.timezone);
  const [dailySummaryEnabled, setDailySummaryEnabled] = useState(schedule.dailySummaryEnabled);
  const [minNotificationPriority, setMinNotificationPriority] = useState<'P1' | 'P2' | 'P3'>(
    schedule.minNotificationPriority,
  );
  const [isActive, setIsActive] = useState(schedule.isActive);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setCronExpression(schedule.cronExpression);
    setTimezone(schedule.timezone);
    setDailySummaryEnabled(schedule.dailySummaryEnabled);
    setMinNotificationPriority(schedule.minNotificationPriority);
    setIsActive(schedule.isActive);
  }, [schedule]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/schedule', {
        method: 'PUT',
        body: JSON.stringify({
          cronExpression,
          timezone,
          dailySummaryEnabled,
          minNotificationPriority,
          isActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save schedule.');
      }
      await onRefresh();
      setMessage('Schedule and alert preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule.');
    } finally {
      setSaving(false);
    }
  };

  const handleDailySummary = async () => {
    setGenerating(true);
    setError('');
    try {
      const response = await authFetch('/api/notifications/daily-summary', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate summary.');
      }
      await onRefresh();
      setMessage('Daily summary generated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate summary.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await onRefresh();
  };

  const handleMarkAllRead = async () => {
    await authFetch('/api/notifications/read-all', { method: 'POST' });
    await onRefresh();
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Schedules & Notifications</h2>
          <p className="mt-1 text-sm text-slate-600">
            Configure daily summary preferences and high-priority match alerts.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDailySummary}
          disabled={generating}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
        >
          <Bell className="h-3.5 w-3.5" />
          {generating ? 'Generating...' : 'Generate Daily Summary'}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Cron Expression</label>
            <input
              type="text"
              required
              value={cronExpression}
              onChange={(e) => setCronExpression(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Timezone</label>
            <input
              type="text"
              required
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Asia/Kolkata"
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Alert Threshold</label>
            <select
              value={minNotificationPriority}
              onChange={(e) => setMinNotificationPriority(e.target.value as 'P1' | 'P2' | 'P3')}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="P1">P1 only</option>
              <option value="P2">P2 and above</option>
              <option value="P3">P3 and above</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            Enable high-priority match alerts
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={dailySummaryEnabled}
              onChange={(e) => setDailySummaryEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            Include daily summary digest
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Last summary run: {formatDateTime(schedule.lastRunAt)}
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-slate-900">
            Notifications ({unreadCount} unread)
          </h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            No alerts yet. High-priority job imports and daily summaries will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
            {notifications.map((note) => (
              <div
                key={note.id}
                className={`flex flex-wrap items-start justify-between gap-4 px-5 py-4 ${
                  note.isRead ? 'bg-white' : 'bg-blue-50/40'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{note.notificationType === 'DAILY_SUMMARY' ? 'Daily summary' : 'Priority alert'}</span>
                    {note.priorityLevel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-700">
                          {note.priorityLevel}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatDateTime(note.createdAt)}</span>
                    {!note.isRead && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-blue-700">Unread</span>
                      </>
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">{note.title}</h4>
                  <p className="mt-0.5 text-sm text-slate-600">{note.message}</p>
                </div>
                {!note.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(note.id)}
                    className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
