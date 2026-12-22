import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import {
  ALL_APPLICATION_STATUSES,
  STATUS_LABELS,
  type ApplicationDetail,
  type ApplicationStatus,
  type ProfileRecord,
  type ResumeRecord,
  type UserRecord,
} from '../../types/app.ts';
import { formatDateTime, safeExternalUrl } from '../../utils/format.ts';

interface ApplicationsViewProps {
  applications: ApplicationDetail[];
  resumes: ResumeRecord[];
  user: UserRecord;
  profile: ProfileRecord;
  onRefresh: () => Promise<void>;
}

export function ApplicationsView({
  applications,
  resumes,
  user,
  profile,
  onRefresh,
}: ApplicationsViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<number | null>(applications[0]?.id ?? null);
  const [questionText, setQuestionText] = useState('');
  const [generatingAnswer, setGeneratingAnswer] = useState(false);
  const [editingAnswerMap, setEditingAnswerMap] = useState<Record<number, string>>({});
  const [confirmSubmission, setConfirmSubmission] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const filtered = applications.filter(
    (app) => statusFilter === 'ALL' || app.status === statusFilter,
  );
  const activeApp =
    filtered.find((app) => app.id === selectedId) ??
    applications.find((app) => app.id === selectedId) ??
    filtered[0] ??
    null;

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleStatusChange = async (
    app: ApplicationDetail,
    nextStatus: ApplicationStatus,
    explicitConfirm?: boolean,
  ) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: app.jobId,
          status: nextStatus,
          resumeId: app.resumeId,
          notes: app.notes,
          userConfirmedSubmission:
            nextStatus === 'APPLIED' ? Boolean(explicitConfirm ?? confirmSubmission) : app.userConfirmedSubmission,
          changeReason: `Moved to ${STATUS_LABELS[nextStatus]}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not update application status.');
      }
      await onRefresh();
      setConfirmSubmission(false);
      setMessage(`Status updated to ${STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeChange = async (app: ApplicationDetail, resumeId: number | null) => {
    setError('');
    try {
      const response = await authFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: app.jobId,
          status: app.status,
          resumeId,
          notes: app.notes,
          userConfirmedSubmission: app.userConfirmedSubmission,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Could not link resume.');
      }
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update resume.');
    }
  };

  const handleNotesSave = async (app: ApplicationDetail, notes: string) => {
    setError('');
    try {
      const response = await authFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: app.jobId,
          status: app.status,
          resumeId: app.resumeId,
          notes,
          userConfirmedSubmission: app.userConfirmedSubmission,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Could not save notes.');
      }
      await onRefresh();
      setMessage('Notes saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save notes.');
    }
  };

  const handleGenerateAnswer = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeApp || questionText.trim().length < 5) {
      setError('Enter a screening question first.');
      return;
    }
    setGeneratingAnswer(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/screening-answers/generate', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: activeApp.id,
          questionText: questionText.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate answer.');
      }
      setQuestionText('');
      await onRefresh();
      setMessage('Grounded screening answer drafted. Review and edit before submitting.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate answer.');
    } finally {
      setGeneratingAnswer(false);
    }
  };

  const handleSaveEditedAnswer = async (answerId: number, text: string) => {
    setError('');
    try {
      const response = await authFetch(`/api/screening-answers/${answerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ userEditedAnswer: text }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not save answer.');
      }
      await onRefresh();
      setMessage('Screening answer updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update answer.');
    }
  };

  const profileFields = [
    { key: 'fullName', label: 'Full Name', value: user.fullName },
    { key: 'email', label: 'Email', value: user.email },
    { key: 'phone', label: 'Phone', value: profile.phone },
    { key: 'location', label: 'Location', value: profile.location },
    { key: 'title', label: 'Current Title', value: profile.currentTitle },
    { key: 'experience', label: 'Experience', value: `${profile.totalExperienceYears} years` },
    {
      key: 'notice',
      label: 'Notice Period',
      value: profile.noticePeriodDays !== null ? `${profile.noticePeriodDays} days` : '',
    },
    {
      key: 'expected',
      label: 'Expected Salary',
      value: profile.expectedSalary ? `${profile.currency} ${profile.expectedSalary}` : '',
    },
    { key: 'linkedin', label: 'LinkedIn', value: profile.linkedinUrl },
    { key: 'github', label: 'GitHub', value: profile.githubUrl },
  ].filter((field) => field.value.trim().length > 0);

  const validUrl = activeApp?.job ? safeExternalUrl(activeApp.job.applyUrl) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Application Tracker & Assistance
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Prepare grounded form fields and screening answers, confirm submission manually, and keep timestamped stage history.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Assistant View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('pipeline')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === 'pipeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Pipeline Board
          </button>
        </div>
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

      {applications.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-slate-900">No tracked applications yet</h3>
          <p className="mt-1 text-sm text-slate-600">
            Open any job in Jobs & Matching and mark it Shortlisted or Ready to Apply to launch the application assistant.
          </p>
        </div>
      ) : viewMode === 'pipeline' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {ALL_APPLICATION_STATUSES.map((stage) => {
            const stageItems = applications.filter((item) => item.status === stage);
            return (
              <div
                key={stage}
                className="flex flex-col rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-semibold text-slate-900">{STATUS_LABELS[stage]}</h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {stageItems.length}
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {stageItems.length === 0 ? (
                    <p className="text-xs text-slate-400">None</p>
                  ) : (
                    stageItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setViewMode('table');
                        }}
                        className="w-full rounded-md border border-slate-200 bg-slate-50/70 p-3 text-left hover:bg-blue-50/60"
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {item.job?.title ?? 'Job'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {item.job?.companyName}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              All ({applications.length})
            </button>
            {ALL_APPLICATION_STATUSES.map((status) => {
              const count = applications.filter((a) => a.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    statusFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {STATUS_LABELS[status]} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-4">
              <div className="max-h-[720px] divide-y divide-slate-100 overflow-auto">
                {filtered.map((app) => {
                  const isActive = activeApp?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(app.id);
                        setConfirmSubmission(false);
                      }}
                      className={`w-full px-4 py-3.5 text-left transition-colors ${
                        isActive ? 'bg-blue-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">
                        {app.job?.title ?? 'Role'}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600">{app.job?.companyName}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {STATUS_LABELS[app.status]}
                        {app.match ? ` · ${Number(app.match.matchScore).toFixed(0)}/100` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 xl:col-span-8">
              {!activeApp ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Select an application to prepare your submission.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {activeApp.job?.title}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {activeApp.job?.companyName}
                        {activeApp.job?.portal ? ` · ${activeApp.job.portal.displayName}` : ''}
                        {activeApp.appliedAt ? ` · Applied ${formatDateTime(activeApp.appliedAt)}` : ''}
                      </p>
                    </div>
                    {validUrl && (
                      <a
                        href={validUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Open Portal Form
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Stage
                      </label>
                      <select
                        disabled={saving}
                        value={activeApp.status}
                        onChange={(e) =>
                          handleStatusChange(activeApp, e.target.value as ApplicationStatus)
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        {ALL_APPLICATION_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Selected Resume
                      </label>
                      <select
                        value={activeApp.resumeId ?? ''}
                        onChange={(e) =>
                          handleResumeChange(
                            activeApp,
                            e.target.value === '' ? null : Number(e.target.value),
                          )
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Default primary resume</option>
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.fileName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {activeApp.status !== 'APPLIED' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                      <label className="flex items-start gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={confirmSubmission}
                          onChange={(e) => setConfirmSubmission(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                        />
                        <span>
                          I have reviewed all fields and submitted this application on the portal.
                        </span>
                      </label>
                      <button
                        type="button"
                        disabled={!confirmSubmission || saving}
                        onClick={() => handleStatusChange(activeApp, 'APPLIED', true)}
                        className="whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        Confirm Applied
                      </button>
                    </div>
                  )}

                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Profile-Based Field Suggestions (One-Click Copy)
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {profileFields.map((field) => (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-500">{field.label}</div>
                            <div className="truncate text-xs font-medium text-slate-900">
                              {field.value}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(field.key, field.value)}
                            className="shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            aria-label={`Copy ${field.label}`}
                          >
                            {copiedKey === field.key ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Screening Question Answer Assistant
                    </h4>
                    <form onSubmit={handleGenerateAnswer} className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        placeholder="Paste screening question (e.g. Describe your experience with PostgreSQL)"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={generatingAnswer}
                        className="whitespace-nowrap rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                      >
                        {generatingAnswer ? 'Drafting...' : 'Draft Answer'}
                      </button>
                    </form>

                    {activeApp.screeningAnswers.map((ans) => {
                      const draftValue =
                        editingAnswerMap[ans.id] ?? ans.userEditedAnswer ?? ans.generatedAnswer;
                      return (
                        <div
                          key={ans.id}
                          className="space-y-2 rounded-md border border-slate-200 bg-slate-50/70 p-3"
                        >
                          <div className="text-xs font-medium text-slate-900">
                            {ans.questionText}
                          </div>
                          <textarea
                            rows={3}
                            value={draftValue}
                            onChange={(e) =>
                              setEditingAnswerMap((prev) => ({
                                ...prev,
                                [ans.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(`ans-${ans.id}`, draftValue)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {copiedKey === `ans-${ans.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedAnswer(ans.id, draftValue)}
                              className="rounded bg-blue-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-800"
                            >
                              Save Edit
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-4">
                    <h4 className="text-xs font-semibold text-slate-900">Notes</h4>
                    <NotesEditor
                      key={activeApp.id}
                      initialValue={activeApp.notes}
                      onSave={(text) => handleNotesSave(activeApp, text)}
                    />
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-4">
                    <h4 className="text-xs font-semibold text-slate-900">Status History</h4>
                    <div className="space-y-1.5 text-xs text-slate-600">
                      {activeApp.history.map((entry) => (
                        <div key={entry.id} className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {formatDateTime(entry.changedAt)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-800">
                            {entry.previousStatus
                              ? `${STATUS_LABELS[entry.previousStatus as ApplicationStatus] ?? entry.previousStatus} → ${STATUS_LABELS[entry.newStatus as ApplicationStatus] ?? entry.newStatus}`
                              : STATUS_LABELS[entry.newStatus as ApplicationStatus] ?? entry.newStatus}
                          </span>
                          {entry.changeReason && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{entry.changeReason}</span>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NotesEditor({
  initialValue,
  onSave,
}: {
  initialValue: string;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div className="space-y-2">
      <textarea
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Interview dates, recruiter notes, or follow-up reminders..."
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
      />
      <button
        type="button"
        onClick={() => onSave(value)}
        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        Save Notes
      </button>
    </div>
  );
}
