import type { ParsedResumeData, SemanticAnalysisData } from '../db/schema.ts';

export type AppRoute =
  | 'dashboard'
  | 'jobs'
  | 'applications'
  | 'resumes'
  | 'preferences'
  | 'profile'
  | 'schedules'
  | 'extension';

export type ApplicationStatus =
  | 'SAVED'
  | 'SHORTLISTED'
  | 'READY_TO_APPLY'
  | 'APPLIED'
  | 'ASSESSMENT'
  | 'INTERVIEW'
  | 'REJECTED'
  | 'OFFER';

export const ALL_APPLICATION_STATUSES: ApplicationStatus[] = [
  'SAVED',
  'SHORTLISTED',
  'READY_TO_APPLY',
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'REJECTED',
  'OFFER',
];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SAVED: 'Saved',
  SHORTLISTED: 'Shortlisted',
  READY_TO_APPLY: 'Ready to apply',
  APPLIED: 'Applied',
  ASSESSMENT: 'Assessment',
  INTERVIEW: 'Interview',
  REJECTED: 'Rejected',
  OFFER: 'Offer',
};

export interface UserRecord {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: string;
}

export interface ProfileRecord {
  id: number;
  userId: number;
  phone: string;
  location: string;
  currentTitle: string;
  totalExperienceYears: string;
  currentSalary: string | null;
  expectedSalary: string | null;
  currency: string;
  noticePeriodDays: number | null;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  summary: string;
}

export interface PreferencesRecord {
  id: number;
  userId: number;
  preferredTitles: string[];
  technicalSkills: string[];
  minExperienceYears: string;
  maxExperienceYears: string | null;
  minSalary: string | null;
  expectedSalary: string | null;
  currency: string;
  preferredLocations: string[];
  workModes: string[];
  noticePeriodDays: number | null;
  employmentTypes: string[];
  excludedCompanies: string[];
  excludedKeywords: string[];
}

export interface PriorityConfigRecord {
  id: number;
  priorityLevel: 'P1' | 'P2' | 'P3';
  label: string;
  minMatchScore: string;
  skillWeight: string;
  experienceWeight: string;
  salaryWeight: string;
  locationWeight: string;
  roleWeight: string;
}

export interface PortalRecord {
  id: number;
  portalCode: 'NAUKRI' | 'INSTAHYRE' | 'WELLFOUND' | 'INDEED' | 'APNA';
  displayName: string;
  baseUrl: string;
  adapterKey: string;
  integrationMode: string;
  isEnabled: boolean;
}

export interface ResumeRecord {
  id: number;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  rawText: string;
  parsedData: ParsedResumeData | null;
  isPrimary: boolean;
  uploadedAt: string;
}

export interface MatchRecord {
  id: number;
  jobId: number;
  resumeId: number | null;
  matchScore: string;
  skillScore: string;
  experienceScore: string;
  salaryScore: string;
  locationScore: string;
  roleScore: string;
  priorityLevel: 'P1' | 'P2' | 'P3' | null;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  semanticAnalysis: SemanticAnalysisData | null;
  isExcluded: boolean;
  exclusionReason: string;
  evaluatedAt: string;
}

export interface ApplicationSummary {
  id: number;
  jobId: number;
  resumeId: number | null;
  status: ApplicationStatus;
  userConfirmedSubmission: boolean;
  appliedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobWithMatch {
  id: number;
  portalId: number;
  externalJobId: string;
  title: string;
  companyName: string;
  location: string;
  workMode: string;
  employmentType: string;
  minExperienceYears: string | null;
  maxExperienceYears: string | null;
  minSalary: string | null;
  maxSalary: string | null;
  currency: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  applyUrl: string;
  sourceType: string;
  discoveredAt: string;
  portal: PortalRecord | null;
  match: MatchRecord | null;
  application: ApplicationSummary | null;
}

export interface StatusHistoryRecord {
  id: number;
  applicationId: number;
  previousStatus: string | null;
  newStatus: string;
  changeReason: string;
  changedAt: string;
}

export interface ScreeningAnswerRecord {
  id: number;
  applicationId: number;
  questionText: string;
  generatedAnswer: string;
  userEditedAnswer: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationDetail extends ApplicationSummary {
  job: (Omit<JobWithMatch, 'match' | 'application'>) | null;
  match: MatchRecord | null;
  history: StatusHistoryRecord[];
  screeningAnswers: ScreeningAnswerRecord[];
}

export interface ScheduleRecord {
  id: number;
  cronExpression: string;
  timezone: string;
  dailySummaryEnabled: boolean;
  minNotificationPriority: 'P1' | 'P2' | 'P3';
  isActive: boolean;
  lastRunAt: string | null;
}

export interface NotificationRecord {
  id: number;
  jobId: number | null;
  notificationType: string;
  title: string;
  message: string;
  priorityLevel: 'P1' | 'P2' | 'P3' | null;
  isRead: boolean;
  createdAt: string;
}

export interface MeResponse {
  user: UserRecord;
  profile: ProfileRecord;
  preferences: PreferencesRecord;
  priorities: PriorityConfigRecord[];
  schedule: ScheduleRecord;
  portals: PortalRecord[];
}
