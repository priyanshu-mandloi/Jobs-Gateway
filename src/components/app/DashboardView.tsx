import { ArrowRight, FileUp, Plus, RefreshCw } from 'lucide-react';
import {
  STATUS_LABELS,
  type AppRoute,
  type ApplicationDetail,
  type JobWithMatch,
  type NotificationRecord,
  type PortalRecord,
  type ResumeRecord,
} from '../../types/app.ts';

interface DashboardViewProps {
  userName: string;
  jobs: JobWithMatch[];
  applications: ApplicationDetail[];
  resumes: ResumeRecord[];
  notifications: NotificationRecord[];
  portals: PortalRecord[];
  onNavigate: (route: AppRoute) => void;
  onRescore: () => void;
  rescoring: boolean;
}

export function DashboardView({
  userName,
  jobs,
  applications,
  resumes,
  notifications,
  portals,
  onNavigate,
  onRescore,
  rescoring,
}: DashboardViewProps) {
  const p1Jobs = jobs.filter((j) => j.match?.priorityLevel === 'P1' && !j.match.isExcluded);
  const p2Jobs = jobs.filter((j) => j.match?.priorityLevel === 'P2' && !j.match.isExcluded);
  const activeApps = applications.filter((a) =>
    ['APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFER'].includes(a.status),
  );
  const unreadAlerts = notifications.filter((n) => !n.isRead).length;
  const topJobs = jobs.filter((j) => !j.match?.isExcluded).slice(0, 6);
  const primaryResume = resumes.find((r) => r.isPrimary) ?? resumes[0] ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome back, {userName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {primaryResume
              ? `Active resume: ${primaryResume.fileName} · ${primaryResume.parsedData?.skills.length ?? 0} extracted skills`
              : 'Upload a resume to unlock full skill matching and grounded screening answers.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRescore}
            disabled={rescoring || jobs.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rescoring ? 'animate-spin' : ''}`} />
            Re-score Jobs
          </button>
          <button
            type="button"
            onClick={() => onNavigate('resumes')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <FileUp className="h-3.5 w-3.5" />
            Upload Resume
          </button>
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Import Job
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-5 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Tracked Jobs</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{jobs.length}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">P1 High Priority</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{p1Jobs.length}</p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{p2Jobs.length} in P2</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Active Applications</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{activeApps.length}</p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {applications.length} total tracked
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Unread Alerts</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{unreadAlerts}</p>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-slate-900">Top Matched Opportunities</h3>
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-700 hover:text-blue-800"
          >
            View all jobs
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {topJobs.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
            <h4 className="text-base font-semibold text-slate-900">No jobs added yet</h4>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Import a job description from Naukri, Instahyre, Wellfound, Indeed, or Apna Jobs to compute your deterministic match score and AI analysis.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="mt-5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Import First Job
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Role & Company</th>
                  <th className="px-4 py-3">Portal</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {topJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onNavigate('jobs')}
                        className="text-left hover:underline"
                      >
                        <div className="font-medium text-slate-900">{job.title}</div>
                        <div className="text-xs text-slate-500">
                          {job.companyName}
                          {job.location ? ` · ${job.location}` : ''}
                          {` · ${job.workMode}`}
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {job.portal?.displayName ?? 'Manual'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {job.match ? `${Number(job.match.matchScore).toFixed(0)}/100` : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {job.match?.priorityLevel ?? 'Below P3'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {job.application ? STATUS_LABELS[job.application.status] : 'Not tracked'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-slate-900">Portal Adapter Distribution</h3>
          <button
            type="button"
            onClick={() => onNavigate('extension')}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-700 hover:text-blue-800"
          >
            Chrome Extension
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Portal</th>
                <th className="px-4 py-3">Adapter Key</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Jobs Imported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {portals.map((portal) => {
                const count = jobs.filter((j) => j.portalId === portal.id).length;
                return (
                  <tr key={portal.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{portal.displayName}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{portal.adapterKey}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      User-authorized import
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-sm text-slate-900 tabular-nums">
                      {count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
