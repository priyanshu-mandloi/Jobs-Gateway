import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface ParsedResumeExperience {
  companyName: string;
  jobTitle: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}

export interface ParsedResumeEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  grade: string;
}

export interface ParsedResumeProject {
  title: string;
  description: string;
  techStack: string[];
  projectUrl: string;
}

export interface ParsedResumeData {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  currentTitle: string;
  totalExperienceYears: number;
  summary: string;
  skills: string[];
  experiences: ParsedResumeExperience[];
  educations: ParsedResumeEducation[];
  projects: ParsedResumeProject[];
}

export interface SemanticAnalysisData {
  summary: string;
  strengths: string[];
  gaps: string[];
  preparationTips: string[];
  roleFitNotes: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default(''),
  role: text('role').notNull().default('USER'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userProfiles = pgTable('user_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  phone: text('phone').notNull().default(''),
  location: text('location').notNull().default(''),
  currentTitle: text('current_title').notNull().default(''),
  totalExperienceYears: numeric('total_experience_years', { precision: 4, scale: 1 }).notNull().default('0.0'),
  currentSalary: numeric('current_salary', { precision: 14, scale: 2 }),
  expectedSalary: numeric('expected_salary', { precision: 14, scale: 2 }),
  currency: text('currency').notNull().default('INR'),
  noticePeriodDays: integer('notice_period_days'),
  linkedinUrl: text('linkedin_url').notNull().default(''),
  githubUrl: text('github_url').notNull().default(''),
  portfolioUrl: text('portfolio_url').notNull().default(''),
  summary: text('summary').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const resumes = pgTable('resumes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull().default('application/pdf'),
  fileSizeBytes: integer('file_size_bytes').notNull().default(0),
  rawText: text('raw_text').notNull().default(''),
  parsedData: jsonb('parsed_data').$type<ParsedResumeData>(),
  isPrimary: boolean('is_primary').notNull().default(false),
  uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
});

export const jobPreferences = pgTable('job_preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  preferredTitles: jsonb('preferred_titles').$type<string[]>().notNull().default([]),
  technicalSkills: jsonb('technical_skills').$type<string[]>().notNull().default([]),
  minExperienceYears: numeric('min_experience_years', { precision: 4, scale: 1 }).notNull().default('0.0'),
  maxExperienceYears: numeric('max_experience_years', { precision: 4, scale: 1 }),
  minSalary: numeric('min_salary', { precision: 14, scale: 2 }),
  expectedSalary: numeric('expected_salary', { precision: 14, scale: 2 }),
  currency: text('currency').notNull().default('INR'),
  preferredLocations: jsonb('preferred_locations').$type<string[]>().notNull().default([]),
  workModes: jsonb('work_modes').$type<string[]>().notNull().default(['REMOTE', 'HYBRID']),
  noticePeriodDays: integer('notice_period_days'),
  employmentTypes: jsonb('employment_types').$type<string[]>().notNull().default(['FULL_TIME']),
  excludedCompanies: jsonb('excluded_companies').$type<string[]>().notNull().default([]),
  excludedKeywords: jsonb('excluded_keywords').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const priorityConfigs = pgTable(
  'priority_configs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    priorityLevel: text('priority_level').notNull(),
    label: text('label').notNull(),
    minMatchScore: numeric('min_match_score', { precision: 5, scale: 2 }).notNull(),
    skillWeight: numeric('skill_weight', { precision: 5, scale: 2 }).notNull().default('0.35'),
    experienceWeight: numeric('experience_weight', { precision: 5, scale: 2 }).notNull().default('0.20'),
    salaryWeight: numeric('salary_weight', { precision: 5, scale: 2 }).notNull().default('0.15'),
    locationWeight: numeric('location_weight', { precision: 5, scale: 2 }).notNull().default('0.15'),
    roleWeight: numeric('role_weight', { precision: 5, scale: 2 }).notNull().default('0.15'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_priority_configs_user_level').on(table.userId, table.priorityLevel),
  ],
);

export const jobPortals = pgTable('job_portals', {
  id: serial('id').primaryKey(),
  portalCode: text('portal_code').notNull().unique(),
  displayName: text('display_name').notNull(),
  baseUrl: text('base_url').notNull(),
  adapterKey: text('adapter_key').notNull().unique(),
  integrationMode: text('integration_mode').notNull().default('USER_AUTHORIZED_BROWSER'),
  isEnabled: boolean('is_enabled').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const jobs = pgTable(
  'jobs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    portalId: integer('portal_id')
      .references(() => jobPortals.id, { onDelete: 'restrict' })
      .notNull(),
    externalJobId: text('external_job_id').notNull(),
    title: text('title').notNull(),
    companyName: text('company_name').notNull(),
    location: text('location').notNull().default(''),
    workMode: text('work_mode').notNull().default('HYBRID'),
    employmentType: text('employment_type').notNull().default('FULL_TIME'),
    minExperienceYears: numeric('min_experience_years', { precision: 4, scale: 1 }),
    maxExperienceYears: numeric('max_experience_years', { precision: 4, scale: 1 }),
    minSalary: numeric('min_salary', { precision: 14, scale: 2 }),
    maxSalary: numeric('max_salary', { precision: 14, scale: 2 }),
    currency: text('currency').notNull().default('INR'),
    description: text('description').notNull(),
    requiredSkills: jsonb('required_skills').$type<string[]>().notNull().default([]),
    preferredSkills: jsonb('preferred_skills').$type<string[]>().notNull().default([]),
    applyUrl: text('apply_url').notNull().default(''),
    sourceType: text('source_type').notNull().default('MANUAL_IMPORT'),
    discoveredAt: timestamp('discovered_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_jobs_user_portal_ext').on(table.userId, table.portalId, table.externalJobId),
  ],
);

export const jobMatches = pgTable(
  'job_matches',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    resumeId: integer('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
    matchScore: numeric('match_score', { precision: 5, scale: 2 }).notNull(),
    skillScore: numeric('skill_score', { precision: 5, scale: 2 }).notNull(),
    experienceScore: numeric('experience_score', { precision: 5, scale: 2 }).notNull(),
    salaryScore: numeric('salary_score', { precision: 5, scale: 2 }).notNull(),
    locationScore: numeric('location_score', { precision: 5, scale: 2 }).notNull(),
    roleScore: numeric('role_score', { precision: 5, scale: 2 }).notNull(),
    priorityLevel: text('priority_level'),
    matchedSkills: jsonb('matched_skills').$type<string[]>().notNull().default([]),
    missingSkills: jsonb('missing_skills').$type<string[]>().notNull().default([]),
    explanation: text('explanation').notNull().default(''),
    semanticAnalysis: jsonb('semantic_analysis').$type<SemanticAnalysisData>(),
    isExcluded: boolean('is_excluded').notNull().default(false),
    exclusionReason: text('exclusion_reason').notNull().default(''),
    evaluatedAt: timestamp('evaluated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_job_matches_user_job').on(table.userId, table.jobId)],
);

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    resumeId: integer('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('SAVED'),
    appliedVia: text('applied_via').notNull().default('ASSISTED'),
    userConfirmedSubmission: boolean('user_confirmed_submission').notNull().default(false),
    appliedAt: timestamp('applied_at', { withTimezone: true }),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_applications_user_job').on(table.userId, table.jobId)],
);

export const applicationStatusHistory = pgTable('application_status_history', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id')
    .references(() => applications.id, { onDelete: 'cascade' })
    .notNull(),
  previousStatus: text('previous_status'),
  newStatus: text('new_status').notNull(),
  changeReason: text('change_reason').notNull().default(''),
  changedAt: timestamp('changed_at', { withTimezone: true }).defaultNow().notNull(),
});

export const screeningAnswers = pgTable('screening_answers', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id')
    .references(() => applications.id, { onDelete: 'cascade' })
    .notNull(),
  questionText: text('question_text').notNull(),
  generatedAnswer: text('generated_answer').notNull(),
  userEditedAnswer: text('user_edited_answer'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const discoverySchedules = pgTable('discovery_schedules', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  cronExpression: text('cron_expression').notNull().default('0 8 * * *'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  dailySummaryEnabled: boolean('daily_summary_enabled').notNull().default(true),
  minNotificationPriority: text('min_notification_priority').notNull().default('P1'),
  isActive: boolean('is_active').notNull().default(true),
  lastRunAt: timestamp('last_run_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  jobId: integer('job_id').references(() => jobs.id, { onDelete: 'set null' }),
  notificationType: text('notification_type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  priorityLevel: text('priority_level'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
