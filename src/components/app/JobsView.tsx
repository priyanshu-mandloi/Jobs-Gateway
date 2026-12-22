import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import {
  STATUS_LABELS,
  type JobWithMatch,
  type PortalRecord,
} from '../../types/app.ts';
import {
  formatSalaryRange,
  joinCommaList,
  safeExternalUrl,
  splitCommaList,
} from '../../utils/format.ts';

interface JobsViewProps {
  jobs: JobWithMatch[];
  portals: PortalRecord[];
  onRefresh: () => Promise<void>;
  onOpenApplications: () => void;
}

export function JobsView({ jobs, portals, onRefresh, onOpenApplications }: JobsViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [portalFilter, setPortalFilter] = useState<string>('ALL');
  const [selectedJobId, setSelectedJobId] = useState<number | null>(jobs[0]?.id ?? null);
  const [showImport, setShowImport] = useState(false);

  const [rawJdText, setRawJdText] = useState('');
  const [portalCode, setPortalCode] = useState<'NAUKRI' | 'INSTAHYRE' | 'WELLFOUND' | 'INDEED' | 'APNA'>('NAUKRI');
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<'REMOTE' | 'HYBRID' | 'ONSITE'>('HYBRID');
  const [minExp, setMinExp] = useState('');
  const [maxExp, setMaxExp] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [preferredSkills, setPreferredSkills] = useState('');
  const [applyUrl, setApplyUrl] = useState('');

  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [rescoring, setRescoring] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (portalFilter !== 'ALL' && job.portal?.portalCode !== portalFilter) {
        return false;
      }
      if (priorityFilter === 'EXCLUDED') {
        if (!job.match?.isExcluded) {
          return false;
        }
      } else if (priorityFilter !== 'ALL') {
        if (job.match?.isExcluded || job.match?.priorityLevel !== priorityFilter) {
          return false;
        }
      }
      if (!query) {
        return true;
      }
      return (
        job.title.toLowerCase().includes(query) ||
        job.companyName.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(query))
      );
    });
  }, [jobs, portalFilter, priorityFilter, search]);

  const activeJob =
    filteredJobs.find((job) => job.id === selectedJobId) ??
    filteredJobs[0] ??
    null;

  const handleExtract = async () => {
    if (rawJdText.trim().length < 30) {
      setError('Paste at least 30 characters of a job description to extract fields.');
      return;
    }
    setExtracting(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/jobs/extract', {
        method: 'POST',
        body: JSON.stringify({ rawText: rawJdText, applyUrl }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not extract job details.');
      }
      const ex = data.extracted;
      setTitle(ex.title || title);
      setCompanyName(ex.companyName || companyName);
      setLocation(ex.location || location);
      if (ex.workMode === 'REMOTE' || ex.workMode === 'HYBRID' || ex.workMode === 'ONSITE') {
        setWorkMode(ex.workMode);
      }
      setMinExp(ex.minExperienceYears !== null ? String(ex.minExperienceYears) : '');
      setMaxExp(ex.maxExperienceYears !== null ? String(ex.maxExperienceYears) : '');
      setMinSalary(ex.minSalary !== null ? String(ex.minSalary) : '');
      setMaxSalary(ex.maxSalary !== null ? String(ex.maxSalary) : '');
      setCurrency(ex.currency || 'INR');
      setRequiredSkills(joinCommaList(ex.requiredSkills));
      setPreferredSkills(joinCommaList(ex.preferredSkills));
      if (data.detectedPortalCode) {
        setPortalCode(data.detectedPortalCode);
      }
      setMessage('Fields extracted from job description. Review and save below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const resetForm = () => {
    setRawJdText('');
    setTitle('');
    setCompanyName('');
    setLocation('');
    setWorkMode('HYBRID');
    setMinExp('');
    setMaxExp('');
    setMinSalary('');
    setMaxSalary('');
    setRequiredSkills('');
    setPreferredSkills('');
    setApplyUrl('');
  };

  const handleSaveJob = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          portalCode,
          title,
          companyName,
          location,
          workMode,
          minExperienceYears: minExp === '' ? null : Number(minExp),
          maxExperienceYears: maxExp === '' ? null : Number(maxExp),
          minSalary: minSalary === '' ? null : Number(minSalary),
          maxSalary: maxSalary === '' ? null : Number(maxSalary),
          currency,
          description: rawJdText.trim() || `${title} at ${companyName}`,
          requiredSkills: splitCommaList(requiredSkills),
          preferredSkills: splitCommaList(preferredSkills),
          applyUrl,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not save job.');
      }
      resetForm();
      setShowImport(false);
      await onRefresh();
      setSelectedJobId(data.job?.id ?? null);
      setMessage(`Job saved and scored: ${Number(data.match?.matchScore ?? 0).toFixed(0)}/100.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const handleRescore = async () => {
    setRescoring(true);
    setError('');
    try {
      const response = await authFetch('/api/jobs/rescore', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to rescore jobs.');
      }
      await onRefresh();
      setMessage(`Re-scored ${data.rescored} jobs.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rescore jobs.');
    } finally {
      setRescoring(false);
    }
  };

  const handleAnalyze = async (jobId: number) => {
    setAnalyzingId(jobId);
    setError('');
    setMessage('');
    try {
      const response = await authFetch(`/api/jobs/${jobId}/analyze`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Semantic analysis failed.');
      }
      await onRefresh();
      setMessage('AI semantic match explanation updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleTrackApplication = async (jobId: number, status: 'SAVED' | 'SHORTLISTED' | 'READY_TO_APPLY') => {
    setError('');
    try {
      const response = await authFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ jobId, status, changeReason: `Marked as ${STATUS_LABELS[status]}` }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not update application tracker.');
      }
      await onRefresh();
      setMessage(`Application moved to ${STATUS_LABELS[status]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not track application.');
    }
  };

  const handleDeleteJob = async (jobId: number) => {
    setError('');
    try {
      const response = await authFetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Could not delete job.');
      }
      await onRefresh();
      if (selectedJobId === jobId) {
        setSelectedJobId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete job.');
    }
  };

  const validApplyUrl = activeJob ? safeExternalUrl(activeJob.applyUrl) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Jobs & AI Matching</h2>
          <p className="mt-1 text-sm text-slate-600">
            Import job descriptions from any supported portal, score deterministically against your profile, and run AI semantic analysis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRescore}
            disabled={rescoring || jobs.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rescoring ? 'animate-spin' : ''}`} />
            Re-score All
          </button>
          <button
            type="button"
            onClick={() => setShowImport((prev) => !prev)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            {showImport ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showImport ? 'Close Import' : 'Import Job'}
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

      {showImport && (
        <form
          onSubmit={handleSaveJob}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">Import & Normalize Job Posting</h3>
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className="whitespace-nowrap rounded-md border border-blue-700 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-60"
            >
              {extracting ? 'Extracting...' : 'Extract Fields with AI'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Portal URL (optional)</label>
              <input
                type="url"
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://www.naukri.com/..."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Portal Adapter</label>
              <select
                value={portalCode}
                onChange={(e) => setPortalCode(e.target.value as typeof portalCode)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {portals.map((portal) => (
                  <option key={portal.portalCode} value={portal.portalCode}>
                    {portal.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Job Description Text</label>
            <textarea
              rows={5}
              required
              value={rawJdText}
              onChange={(e) => setRawJdText(e.target.value)}
              placeholder="Paste the full job description here, then click Extract Fields with AI..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Job Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Company</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as typeof workMode)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="REMOTE">REMOTE</option>
                <option value="HYBRID">HYBRID</option>
                <option value="ONSITE">ONSITE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Min Exp (yrs)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Max Exp (yrs)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={maxExp}
                onChange={(e) => setMaxExp(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Min Salary</label>
              <input
                type="number"
                min="0"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Max Salary</label>
              <input
                type="number"
                min="0"
                value={maxSalary}
                onChange={(e) => setMaxSalary(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="Java, Spring Boot, PostgreSQL"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Preferred Skills (comma-separated)
              </label>
              <input
                type="text"
                value={preferredSkills}
                onChange={(e) => setPreferredSkills(e.target.value)}
                placeholder="Docker, Kubernetes, Redis"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save & Score Job'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'P1', 'P2', 'P3', 'EXCLUDED'].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setPriorityFilter(lvl)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                priorityFilter === lvl
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {lvl === 'ALL' ? 'All Priorities' : lvl === 'EXCLUDED' ? 'Excluded' : lvl}
            </button>
          ))}
          <select
            value={portalFilter}
            onChange={(e) => setPortalFilter(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Portals</option>
            {portals.map((portal) => (
              <option key={portal.portalCode} value={portal.portalCode}>
                {portal.displayName}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, company, skill..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-5">
          {filteredJobs.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              {jobs.length === 0
                ? 'No jobs imported yet. Click Import Job above to add your first opportunity.'
                : 'No jobs match your current filters.'}
            </div>
          ) : (
            <div className="max-h-[680px] divide-y divide-slate-100 overflow-auto">
              {filteredJobs.map((job) => {
                const isSelected = activeJob?.id === job.id;
                const score = job.match ? Number(job.match.matchScore).toFixed(0) : '—';
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedJobId(job.id)}
                    className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {job.title}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-600">
                        {job.companyName}
                        {job.location ? ` · ${job.location}` : ''}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {job.portal?.displayName ?? 'Manual'} · {job.workMode}
                        {job.match?.isExcluded
                          ? ' · Excluded'
                          : job.match?.priorityLevel
                            ? ` · ${job.match.priorityLevel}`
                            : ''}
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono">
                      <div className="text-base font-semibold text-slate-900 tabular-nums">
                        {score}
                      </div>
                      <div className="text-[11px] text-slate-400">/ 100</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-7">
          {!activeJob ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Select a job opportunity to view its score breakdown and AI analysis.
            </p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    {activeJob.portal?.displayName ?? 'Manual'} · {activeJob.workMode} ·{' '}
                    {formatSalaryRange(activeJob.minSalary, activeJob.maxSalary, activeJob.currency)}
                  </div>
                  <h3 className="mt-1 text-xl font-semibold text-slate-900">{activeJob.title}</h3>
                  <p className="text-sm text-slate-600">
                    {activeJob.companyName}
                    {activeJob.location ? ` · ${activeJob.location}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {validApplyUrl && (
                    <a
                      href={validApplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Open Posting
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(activeJob.id)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {activeJob.match && (
                <div className="space-y-4">
                  {activeJob.match.isExcluded ? (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                      {activeJob.match.exclusionReason}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 border-b border-slate-200 pb-4 sm:grid-cols-6">
                      <div>
                        <p className="text-[11px] text-slate-500">Overall</p>
                        <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                          {Number(activeJob.match.matchScore).toFixed(0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Skills</p>
                        <p className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                          {Number(activeJob.match.skillScore).toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Exp</p>
                        <p className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                          {Number(activeJob.match.experienceScore).toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Salary</p>
                        <p className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                          {Number(activeJob.match.salaryScore).toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Location</p>
                        <p className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                          {Number(activeJob.match.locationScore).toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Role</p>
                        <p className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                          {Number(activeJob.match.roleScore).toFixed(0)}%
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700">
                        Matched Skills ({activeJob.match.matchedSkills.length})
                      </h4>
                      <p className="mt-1 text-xs text-slate-700">
                        {activeJob.match.matchedSkills.length > 0
                          ? activeJob.match.matchedSkills.join(' · ')
                          : 'None matched yet.'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700">
                        Missing Skills ({activeJob.match.missingSkills.length})
                      </h4>
                      <p className="mt-1 text-xs text-slate-700">
                        {activeJob.match.missingSkills.length > 0
                          ? activeJob.match.missingSkills.join(' · ')
                          : 'No skill gaps detected.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-y border-slate-200 py-3">
                <button
                  type="button"
                  onClick={() => handleAnalyze(activeJob.id)}
                  disabled={analyzingId === activeJob.id}
                  className="whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {analyzingId === activeJob.id ? 'Analyzing...' : 'Run AI Semantic Analysis'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTrackApplication(activeJob.id, 'SHORTLISTED')}
                  className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => handleTrackApplication(activeJob.id, 'READY_TO_APPLY')}
                  className="whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Ready to Apply
                </button>
                {activeJob.application && (
                  <button
                    type="button"
                    onClick={onOpenApplications}
                    className="whitespace-nowrap text-xs font-medium text-blue-700 hover:underline"
                  >
                    Open in Tracker ({STATUS_LABELS[activeJob.application.status]})
                  </button>
                )}
              </div>

              {activeJob.match?.semanticAnalysis && (
                <div className="space-y-3 rounded-md bg-slate-50 p-4 text-xs">
                  <h4 className="font-semibold text-slate-900">AI Semantic Analysis</h4>
                  <p className="leading-relaxed text-slate-700">
                    {activeJob.match.semanticAnalysis.summary}
                  </p>
                  {activeJob.match.semanticAnalysis.strengths.length > 0 && (
                    <div>
                      <span className="font-semibold text-slate-800">Strengths: </span>
                      <span className="text-slate-600">
                        {activeJob.match.semanticAnalysis.strengths.join(' · ')}
                      </span>
                    </div>
                  )}
                  {activeJob.match.semanticAnalysis.gaps.length > 0 && (
                    <div>
                      <span className="font-semibold text-slate-800">Gaps: </span>
                      <span className="text-slate-600">
                        {activeJob.match.semanticAnalysis.gaps.join(' · ')}
                      </span>
                    </div>
                  )}
                  {activeJob.match.semanticAnalysis.preparationTips.length > 0 && (
                    <div>
                      <span className="font-semibold text-slate-800">Preparation: </span>
                      <span className="text-slate-600">
                        {activeJob.match.semanticAnalysis.preparationTips.join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-700">Job Description</h4>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                  {activeJob.description}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
