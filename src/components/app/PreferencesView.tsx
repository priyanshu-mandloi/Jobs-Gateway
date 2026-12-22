import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { PreferencesRecord, PriorityConfigRecord } from '../../types/app.ts';
import { joinCommaList, splitCommaList } from '../../utils/format.ts';

interface PreferencesViewProps {
  preferences: PreferencesRecord;
  priorities: PriorityConfigRecord[];
  onSaved: () => Promise<void>;
}

interface EditablePriority {
  priorityLevel: 'P1' | 'P2' | 'P3';
  label: string;
  minMatchScore: string;
  skillWeight: string;
  experienceWeight: string;
  salaryWeight: string;
  locationWeight: string;
  roleWeight: string;
}

const WORK_MODE_OPTIONS = ['REMOTE', 'HYBRID', 'ONSITE'] as const;

export function PreferencesView({ preferences, priorities, onSaved }: PreferencesViewProps) {
  const [tab, setTab] = useState<'preferences' | 'priority'>('preferences');
  const [preferredTitles, setPreferredTitles] = useState(joinCommaList(preferences.preferredTitles));
  const [technicalSkills, setTechnicalSkills] = useState(joinCommaList(preferences.technicalSkills));
  const [minExp, setMinExp] = useState(preferences.minExperienceYears);
  const [maxExp, setMaxExp] = useState(preferences.maxExperienceYears ?? '');
  const [minSalary, setMinSalary] = useState(preferences.minSalary ?? '');
  const [expectedSalary, setExpectedSalary] = useState(preferences.expectedSalary ?? '');
  const [currency, setCurrency] = useState(preferences.currency || 'INR');
  const [preferredLocations, setPreferredLocations] = useState(joinCommaList(preferences.preferredLocations));
  const [workModes, setWorkModes] = useState<string[]>(preferences.workModes ?? ['REMOTE', 'HYBRID']);
  const [noticePeriodDays, setNoticePeriodDays] = useState(
    preferences.noticePeriodDays !== null ? String(preferences.noticePeriodDays) : '',
  );
  const [employmentTypes, setEmploymentTypes] = useState(joinCommaList(preferences.employmentTypes));
  const [excludedCompanies, setExcludedCompanies] = useState(joinCommaList(preferences.excludedCompanies));
  const [excludedKeywords, setExcludedKeywords] = useState(joinCommaList(preferences.excludedKeywords));

  const [priorityRows, setPriorityRows] = useState<EditablePriority[]>(() =>
    priorities.map((row) => ({
      priorityLevel: row.priorityLevel,
      label: row.label,
      minMatchScore: String(Number(row.minMatchScore)),
      skillWeight: String(Number(row.skillWeight)),
      experienceWeight: String(Number(row.experienceWeight)),
      salaryWeight: String(Number(row.salaryWeight)),
      locationWeight: String(Number(row.locationWeight)),
      roleWeight: String(Number(row.roleWeight)),
    })),
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setPreferredTitles(joinCommaList(preferences.preferredTitles));
    setTechnicalSkills(joinCommaList(preferences.technicalSkills));
    setMinExp(preferences.minExperienceYears);
    setMaxExp(preferences.maxExperienceYears ?? '');
    setMinSalary(preferences.minSalary ?? '');
    setExpectedSalary(preferences.expectedSalary ?? '');
    setCurrency(preferences.currency || 'INR');
    setPreferredLocations(joinCommaList(preferences.preferredLocations));
    setWorkModes(preferences.workModes ?? ['REMOTE', 'HYBRID']);
    setNoticePeriodDays(
      preferences.noticePeriodDays !== null ? String(preferences.noticePeriodDays) : '',
    );
    setEmploymentTypes(joinCommaList(preferences.employmentTypes));
    setExcludedCompanies(joinCommaList(preferences.excludedCompanies));
    setExcludedKeywords(joinCommaList(preferences.excludedKeywords));
  }, [preferences]);

  useEffect(() => {
    setPriorityRows(
      priorities.map((row) => ({
        priorityLevel: row.priorityLevel,
        label: row.label,
        minMatchScore: String(Number(row.minMatchScore)),
        skillWeight: String(Number(row.skillWeight)),
        experienceWeight: String(Number(row.experienceWeight)),
        salaryWeight: String(Number(row.salaryWeight)),
        locationWeight: String(Number(row.locationWeight)),
        roleWeight: String(Number(row.roleWeight)),
      })),
    );
  }, [priorities]);

  const toggleWorkMode = (mode: string) => {
    setWorkModes((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode],
    );
  };

  const handleSavePreferences = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          preferredTitles: splitCommaList(preferredTitles),
          technicalSkills: splitCommaList(technicalSkills),
          minExperienceYears: Number(minExp || 0),
          maxExperienceYears: maxExp === '' ? null : Number(maxExp),
          minSalary: minSalary === '' ? null : Number(minSalary),
          expectedSalary: expectedSalary === '' ? null : Number(expectedSalary),
          currency,
          preferredLocations: splitCommaList(preferredLocations),
          workModes,
          noticePeriodDays: noticePeriodDays === '' ? null : Number(noticePeriodDays),
          employmentTypes: splitCommaList(employmentTypes),
          excludedCompanies: splitCommaList(excludedCompanies),
          excludedKeywords: splitCommaList(excludedKeywords),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save preferences.');
      }
      await onSaved();
      setMessage(`Preferences saved and ${data.rescored ?? 0} jobs re-scored.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const updatePriorityField = (
    level: 'P1' | 'P2' | 'P3',
    field: keyof EditablePriority,
    value: string,
  ) => {
    setPriorityRows((prev) =>
      prev.map((row) => (row.priorityLevel === level ? { ...row, [field]: value } : row)),
    );
  };

  const handleSavePriorities = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/priorities', {
        method: 'PUT',
        body: JSON.stringify({
          configs: priorityRows.map((row) => ({
            priorityLevel: row.priorityLevel,
            label: row.label,
            minMatchScore: Number(row.minMatchScore),
            skillWeight: Number(row.skillWeight),
            experienceWeight: Number(row.experienceWeight),
            salaryWeight: Number(row.salaryWeight),
            locationWeight: Number(row.locationWeight),
            roleWeight: Number(row.roleWeight),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save priority rules.');
      }
      await onSaved();
      setMessage(`Priority engine updated and ${data.rescored ?? 0} jobs re-scored.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save priority rules.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Preferences & Priority Engine</h2>
          <p className="mt-1 text-sm text-slate-600">
            Saving changes automatically re-computes deterministic match scores and exclusions for all tracked jobs.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('preferences');
              setError('');
              setMessage('');
            }}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'preferences'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Job Preferences
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('priority');
              setError('');
              setMessage('');
            }}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'priority'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Priority Engine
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

      {tab === 'preferences' ? (
        <form onSubmit={handleSavePreferences} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Preferred Job Titles (comma-separated)
              </label>
              <input
                type="text"
                value={preferredTitles}
                onChange={(e) => setPreferredTitles(e.target.value)}
                placeholder="Backend Engineer, Senior Java Developer, Full Stack Engineer"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Technical Skills (comma-separated)
              </label>
              <input
                type="text"
                value={technicalSkills}
                onChange={(e) => setTechnicalSkills(e.target.value)}
                placeholder="Java, Spring Boot, PostgreSQL, TypeScript, React, Docker"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Min Experience (years)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Max Experience (years)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={maxExp}
                onChange={(e) => setMaxExp(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Minimum Salary</label>
              <input
                type="number"
                min="0"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Expected Salary</label>
              <input
                type="number"
                min="0"
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Notice Period (days)</label>
              <input
                type="number"
                min="0"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Preferred Locations (comma-separated)
              </label>
              <input
                type="text"
                value={preferredLocations}
                onChange={(e) => setPreferredLocations(e.target.value)}
                placeholder="Bengaluru, Hyderabad, Pune, Remote"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">Work Modes</span>
              <div className="mt-2 flex flex-wrap gap-3">
                {WORK_MODE_OPTIONS.map((mode) => (
                  <label key={mode} className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={workModes.includes(mode)}
                      onChange={() => toggleWorkMode(mode)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                    {mode}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Employment Types (comma-separated)
              </label>
              <input
                type="text"
                value={employmentTypes}
                onChange={(e) => setEmploymentTypes(e.target.value)}
                placeholder="FULL_TIME, CONTRACT"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Excluded Companies (mandatory filter)
              </label>
              <input
                type="text"
                value={excludedCompanies}
                onChange={(e) => setExcludedCompanies(e.target.value)}
                placeholder="Company A, Company B"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Excluded Keywords (mandatory filter)
              </label>
              <input
                type="text"
                value={excludedKeywords}
                onChange={(e) => setExcludedKeywords(e.target.value)}
                placeholder="unpaid, internship, commission-only"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Preferences & Re-score'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSavePriorities} className="space-y-4">
          {priorityRows.map((row) => {
            const weightSum =
              Number(row.skillWeight || 0) +
              Number(row.experienceWeight || 0) +
              Number(row.salaryWeight || 0) +
              Number(row.locationWeight || 0) +
              Number(row.roleWeight || 0);
            const sumValid = Math.abs(weightSum - 1) <= 0.015;
            return (
              <div
                key={row.priorityLevel}
                className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {row.priorityLevel}
                    </span>
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => updatePriorityField(row.priorityLevel, 'label', e.target.value)}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-800"
                    />
                  </div>
                  <div
                    className={`font-mono text-xs font-medium tabular-nums ${
                      sumValid ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    Weight sum: {weightSum.toFixed(2)} {sumValid ? '(Valid)' : '(Must equal 1.00)'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Min Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={row.minMatchScore}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'minMatchScore', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Skills</label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={row.skillWeight}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'skillWeight', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Experience</label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={row.experienceWeight}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'experienceWeight', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Salary</label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={row.salaryWeight}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'salaryWeight', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Location</label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={row.locationWeight}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'locationWeight', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">Role</label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={row.roleWeight}
                      onChange={(e) =>
                        updatePriorityField(row.priorityLevel, 'roleWeight', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Priority Rules & Re-score'}
          </button>
        </form>
      )}
    </div>
  );
}
