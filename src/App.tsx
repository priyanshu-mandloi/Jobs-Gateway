import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  Briefcase,
  ClipboardList,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  SlidersHorizontal,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ApplicationsView } from './components/app/ApplicationsView.tsx';
import { DashboardView } from './components/app/DashboardView.tsx';
import { ExtensionView } from './components/app/ExtensionView.tsx';
import { JobsView } from './components/app/JobsView.tsx';
import { PreferencesView } from './components/app/PreferencesView.tsx';
import { ProfileView } from './components/app/ProfileView.tsx';
import { ResumesView } from './components/app/ResumesView.tsx';
import { SchedulesView } from './components/app/SchedulesView.tsx';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type {
  AppRoute,
  ApplicationDetail,
  JobWithMatch,
  MeResponse,
  NotificationRecord,
  ResumeRecord,
} from './types/app.ts';

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs & Matching', icon: Briefcase },
  { id: 'applications', label: 'Applications', icon: ClipboardList },
  { id: 'resumes', label: 'Resumes', icon: FileText },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'schedules', label: 'Schedules & Alerts', icon: Bell },
  { id: 'extension', label: 'Portals & Extension', icon: Globe },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [rescoring, setRescoring] = useState(false);

  const [me, setMe] = useState<MeResponse | null>(null);
  const [jobs, setJobs] = useState<JobWithMatch[]>([]);
  const [applications, setApplications] = useState<ApplicationDetail[]>([]);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const [meRes, jobsRes, appsRes, resumesRes, notifRes] = await Promise.all([
        authFetch('/api/me'),
        authFetch('/api/jobs'),
        authFetch('/api/applications'),
        authFetch('/api/resumes'),
        authFetch('/api/notifications'),
      ]);

      const responses = [meRes, jobsRes, appsRes, resumesRes, notifRes];
      for (const response of responses) {
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not load your JobPilot AI workspace.');
        }
      }

      const [meData, jobsData, appsData, resumesData, notifData] = await Promise.all([
        meRes.json() as Promise<MeResponse>,
        jobsRes.json() as Promise<{ jobs: JobWithMatch[] }>,
        appsRes.json() as Promise<{ applications: ApplicationDetail[] }>,
        resumesRes.json() as Promise<{ resumes: ResumeRecord[] }>,
        notifRes.json() as Promise<{ notifications: NotificationRecord[] }>,
      ]);

      setMe(meData);
      setJobs(jobsData.jobs);
      setApplications(appsData.applications);
      setResumes(resumesData.resumes);
      setNotifications(notifData.notifications);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load workspace data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      void loadAllData();
    } else {
      setMe(null);
      setJobs([]);
      setApplications([]);
      setResumes([]);
      setNotifications([]);
    }
  }, [firebaseUser, loadAllData]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setRoute('dashboard');
  };

  const handleRescoreAll = async () => {
    setRescoring(true);
    try {
      const response = await authFetch('/api/jobs/rescore', { method: 'POST' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to re-score jobs.');
      }
      await loadAllData();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to re-score jobs.');
    } finally {
      setRescoring(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading JobPilot AI...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
        <div className="flex flex-1 flex-col justify-between p-8 sm:p-12 lg:p-16">
          <div className="font-display text-lg font-bold tracking-tight text-slate-900">
            JobPilot AI
          </div>

          <div className="my-12 max-w-xl">
            <p className="text-xs font-medium text-blue-700">
              Universal Job Search & Application Assistance
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Find, evaluate, and track roles across every portal
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Manage your resume, configure P1/P2/P3 priorities, score jobs deterministically from 0 to 100, draft truthful screening answers, and track every application in PostgreSQL.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-slate-200 pt-6 text-sm text-slate-700 sm:grid-cols-3">
              <span>Naukri adapter</span>
              <span>Instahyre adapter</span>
              <span>Wellfound adapter</span>
              <span>Indeed adapter</span>
              <span>Apna Jobs adapter</span>
              <span>Chrome MV3 bundle</span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            No CAPTCHA bypass, no password collection, and no automatic submission without your explicit confirmation.
          </p>
        </div>

        <div className="flex w-full items-center justify-center border-t border-slate-200 bg-white p-8 lg:w-[440px] lg:border-l lg:border-t-0 lg:p-12">
          <div className="w-full max-w-sm space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-600">
                Continue with your Google account to access your private job search workspace.
              </p>
            </div>

            {authError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
            >
              {signingIn ? 'Opening sign-in...' : 'Sign in with Google'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const activeNav = NAV_ITEMS.find((item) => item.id === route) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            JobPilot AI
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = route === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setRoute(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-blue-700' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'schedules' && unreadCount > 0 && (
                      <span className="font-mono text-xs text-blue-700 tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-200 px-4 py-4">
          <div className="truncate text-xs font-medium text-slate-900">
            {me?.user.fullName || firebaseUser.displayName || 'Account'}
          </div>
          <div className="truncate text-xs text-slate-500">{firebaseUser.email}</div>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden whitespace-nowrap text-slate-500 sm:inline">JobPilot AI</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">/</span>
              <h1 className="truncate font-semibold text-slate-900">{activeNav.label}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('jobs')}
            className="whitespace-nowrap shrink-0 rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            Import Job
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {loadError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadAllData()}
                className="whitespace-nowrap rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          )}

          {loadingData && !me ? (
            <div className="space-y-4">
              <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-slate-200" />
              <div className="h-64 w-full animate-pulse rounded-lg bg-slate-200" />
            </div>
          ) : !me ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm text-slate-600">Unable to load your workspace.</p>
              <button
                type="button"
                onClick={() => void loadAllData()}
                className="mt-4 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {route === 'dashboard' && (
                <DashboardView
                  userName={me.user.fullName || 'there'}
                  jobs={jobs}
                  applications={applications}
                  resumes={resumes}
                  notifications={notifications}
                  portals={me.portals}
                  onNavigate={setRoute}
                  onRescore={() => void handleRescoreAll()}
                  rescoring={rescoring}
                />
              )}

              {route === 'jobs' && (
                <JobsView
                  jobs={jobs}
                  portals={me.portals}
                  onRefresh={loadAllData}
                  onOpenApplications={() => setRoute('applications')}
                />
              )}

              {route === 'applications' && (
                <ApplicationsView
                  applications={applications}
                  resumes={resumes}
                  user={me.user}
                  profile={me.profile}
                  onRefresh={loadAllData}
                />
              )}

              {route === 'resumes' && (
                <ResumesView resumes={resumes} onRefresh={loadAllData} />
              )}

              {route === 'preferences' && (
                <PreferencesView
                  preferences={me.preferences}
                  priorities={me.priorities}
                  onSaved={loadAllData}
                />
              )}

              {route === 'profile' && (
                <ProfileView user={me.user} profile={me.profile} onSaved={loadAllData} />
              )}

              {route === 'schedules' && (
                <SchedulesView
                  schedule={me.schedule}
                  notifications={notifications}
                  onRefresh={loadAllData}
                />
              )}

              {route === 'extension' && <ExtensionView portals={me.portals} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
