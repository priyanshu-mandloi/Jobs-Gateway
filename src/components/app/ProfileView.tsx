import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { ProfileRecord, UserRecord } from '../../types/app.ts';

interface ProfileViewProps {
  user: UserRecord;
  profile: ProfileRecord;
  onSaved: () => Promise<void>;
}

export function ProfileView({ user, profile, onSaved }: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [location, setLocation] = useState(profile.location);
  const [currentTitle, setCurrentTitle] = useState(profile.currentTitle);
  const [totalExperienceYears, setTotalExperienceYears] = useState(profile.totalExperienceYears);
  const [currentSalary, setCurrentSalary] = useState(profile.currentSalary ?? '');
  const [expectedSalary, setExpectedSalary] = useState(profile.expectedSalary ?? '');
  const [currency, setCurrency] = useState(profile.currency || 'INR');
  const [noticePeriodDays, setNoticePeriodDays] = useState(
    profile.noticePeriodDays !== null ? String(profile.noticePeriodDays) : '',
  );
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl);
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl);
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolioUrl);
  const [summary, setSummary] = useState(profile.summary);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setFullName(user.fullName);
    setPhone(profile.phone);
    setLocation(profile.location);
    setCurrentTitle(profile.currentTitle);
    setTotalExperienceYears(profile.totalExperienceYears);
    setCurrentSalary(profile.currentSalary ?? '');
    setExpectedSalary(profile.expectedSalary ?? '');
    setCurrency(profile.currency || 'INR');
    setNoticePeriodDays(profile.noticePeriodDays !== null ? String(profile.noticePeriodDays) : '');
    setLinkedinUrl(profile.linkedinUrl);
    setGithubUrl(profile.githubUrl);
    setPortfolioUrl(profile.portfolioUrl);
    setSummary(profile.summary);
  }, [user, profile]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          phone,
          location,
          currentTitle,
          totalExperienceYears: Number(totalExperienceYears || 0),
          currentSalary: currentSalary === '' ? null : Number(currentSalary),
          expectedSalary: expectedSalary === '' ? null : Number(expectedSalary),
          currency,
          noticePeriodDays: noticePeriodDays === '' ? null : Number(noticePeriodDays),
          linkedinUrl,
          githubUrl,
          portfolioUrl,
          summary,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not save profile.');
      }
      await onSaved();
      setMessage('Profile saved and all tracked jobs re-scored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Candidate Profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          Verified details used for deterministic job scoring, application field suggestions, and grounded screening answers.
        </p>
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

      <div className="grid grid-cols-1 gap-5 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Account Email</label>
          <input
            type="email"
            readOnly
            value={user.email}
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Bengaluru, India"
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Current Title</label>
          <input
            type="text"
            value={currentTitle}
            onChange={(e) => setCurrentTitle(e.target.value)}
            placeholder="Senior Software Engineer"
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Total Experience (years)</label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={totalExperienceYears}
            onChange={(e) => setTotalExperienceYears(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Current Salary</label>
          <input
            type="number"
            min="0"
            value={currentSalary}
            onChange={(e) => setCurrentSalary(e.target.value)}
            placeholder="Annual compensation"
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
            placeholder="Target annual compensation"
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
            max="365"
            value={noticePeriodDays}
            onChange={(e) => setNoticePeriodDays(e.target.value)}
            placeholder="30"
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">LinkedIn URL</label>
          <input
            type="url"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/..."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">GitHub URL</label>
          <input
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">Portfolio URL</label>
          <input
            type="url"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">Professional Summary</label>
          <textarea
            rows={4}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise factual summary of your experience and domain focus."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
  );
}
