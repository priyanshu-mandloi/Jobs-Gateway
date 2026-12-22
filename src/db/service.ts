import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  applications,
  applicationStatusHistory,
  discoverySchedules,
  jobMatches,
  jobPortals,
  jobPreferences,
  jobs,
  notifications,
  priorityConfigs,
  resumes,
  screeningAnswers,
  userProfiles,
  users,
  type ParsedResumeData,
  type SemanticAnalysisData,
} from './schema.ts';
import { PORTAL_DEFINITIONS } from '../server/portals.ts';
import { computeDeterministicMatch, type PriorityRule } from '../server/matching.ts';

export const APPLICATION_STATUSES = [
  'SAVED',
  'SHORTLISTED',
  'READY_TO_APPLY',
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'REJECTED',
  'OFFER',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

const PRIORITY_ORDER: Record<string, number> = { P1: 3, P2: 2, P3: 1 };

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error('Database request failed. Please try again.', { cause: error });
}

export async function ensurePortalsSeeded() {
  try {
    for (const def of PORTAL_DEFINITIONS) {
      await db
        .insert(jobPortals)
        .values({
          portalCode: def.portalCode,
          displayName: def.displayName,
          baseUrl: def.baseUrl,
          adapterKey: def.adapterKey,
          integrationMode: def.integrationMode,
          isEnabled: true,
        })
        .onConflictDoNothing({ target: jobPortals.portalCode });
    }
    return await db.select().from(jobPortals).orderBy(jobPortals.id);
  } catch (error) {
    wrapDbError('ensurePortalsSeeded', error);
  }
}

export async function syncUserAccount(uid: string, email: string, fullName: string) {
  try {
    const [user] = await db
      .insert(users)
      .values({ uid, email, fullName: fullName || email.split('@')[0] || 'User' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    await db
      .insert(userProfiles)
      .values({ userId: user.id })
      .onConflictDoNothing({ target: userProfiles.userId });

    await db
      .insert(jobPreferences)
      .values({ userId: user.id })
      .onConflictDoNothing({ target: jobPreferences.userId });

    await db
      .insert(discoverySchedules)
      .values({ userId: user.id })
      .onConflictDoNothing({ target: discoverySchedules.userId });

    const defaultPriorities = [
      {
        priorityLevel: 'P1',
        label: 'High Priority',
        minMatchScore: '80.00',
        skillWeight: '0.35',
        experienceWeight: '0.20',
        salaryWeight: '0.15',
        locationWeight: '0.15',
        roleWeight: '0.15',
      },
      {
        priorityLevel: 'P2',
        label: 'Medium Priority',
        minMatchScore: '60.00',
        skillWeight: '0.35',
        experienceWeight: '0.20',
        salaryWeight: '0.15',
        locationWeight: '0.15',
        roleWeight: '0.15',
      },
      {
        priorityLevel: 'P3',
        label: 'Watchlist',
        minMatchScore: '40.00',
        skillWeight: '0.35',
        experienceWeight: '0.20',
        salaryWeight: '0.15',
        locationWeight: '0.15',
        roleWeight: '0.15',
      },
    ];

    for (const rule of defaultPriorities) {
      await db
        .insert(priorityConfigs)
        .values({ userId: user.id, ...rule })
        .onConflictDoNothing();
    }

    await ensurePortalsSeeded();
    return user;
  } catch (error) {
    wrapDbError('syncUserAccount', error);
  }
}

export async function getProfileBundle(userId: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    const [preferences] = await db.select().from(jobPreferences).where(eq(jobPreferences.userId, userId));
    const priorities = await db
      .select()
      .from(priorityConfigs)
      .where(eq(priorityConfigs.userId, userId))
      .orderBy(priorityConfigs.priorityLevel);
    const [schedule] = await db
      .select()
      .from(discoverySchedules)
      .where(eq(discoverySchedules.userId, userId));
    return { user, profile, preferences, priorities, schedule };
  } catch (error) {
    wrapDbError('getProfileBundle', error);
  }
}

export async function updateUserProfileRecord(
  userId: number,
  data: {
    fullName: string;
    phone: string;
    location: string;
    currentTitle: string;
    totalExperienceYears: number;
    currentSalary: number | null;
    expectedSalary: number | null;
    currency: string;
    noticePeriodDays: number | null;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    summary: string;
  },
) {
  try {
    await db
      .update(users)
      .set({ fullName: data.fullName, updatedAt: new Date() })
      .where(eq(users.id, userId));

    const [profile] = await db
      .insert(userProfiles)
      .values({
        userId,
        phone: data.phone,
        location: data.location,
        currentTitle: data.currentTitle,
        totalExperienceYears: data.totalExperienceYears.toFixed(1),
        currentSalary: data.currentSalary !== null ? data.currentSalary.toFixed(2) : null,
        expectedSalary: data.expectedSalary !== null ? data.expectedSalary.toFixed(2) : null,
        currency: data.currency,
        noticePeriodDays: data.noticePeriodDays,
        linkedinUrl: data.linkedinUrl,
        githubUrl: data.githubUrl,
        portfolioUrl: data.portfolioUrl,
        summary: data.summary,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          phone: data.phone,
          location: data.location,
          currentTitle: data.currentTitle,
          totalExperienceYears: data.totalExperienceYears.toFixed(1),
          currentSalary: data.currentSalary !== null ? data.currentSalary.toFixed(2) : null,
          expectedSalary: data.expectedSalary !== null ? data.expectedSalary.toFixed(2) : null,
          currency: data.currency,
          noticePeriodDays: data.noticePeriodDays,
          linkedinUrl: data.linkedinUrl,
          githubUrl: data.githubUrl,
          portfolioUrl: data.portfolioUrl,
          summary: data.summary,
          updatedAt: new Date(),
        },
      })
      .returning();

    return profile;
  } catch (error) {
    wrapDbError('updateUserProfileRecord', error);
  }
}

export async function listUserResumes(userId: number) {
  try {
    return await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.isPrimary), desc(resumes.uploadedAt));
  } catch (error) {
    wrapDbError('listUserResumes', error);
  }
}

export async function createResumeRecord(
  userId: number,
  input: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    rawText: string;
    parsedData: ParsedResumeData;
    makePrimary: boolean;
  },
) {
  try {
    const existing = await db.select({ id: resumes.id }).from(resumes).where(eq(resumes.userId, userId));
    const shouldBePrimary = input.makePrimary || existing.length === 0;
    if (shouldBePrimary) {
      await db.update(resumes).set({ isPrimary: false }).where(eq(resumes.userId, userId));
    }
    const [created] = await db
      .insert(resumes)
      .values({
        userId,
        fileName: input.fileName,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
        rawText: input.rawText,
        parsedData: input.parsedData,
        isPrimary: shouldBePrimary,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('createResumeRecord', error);
  }
}

export async function setPrimaryResume(userId: number, resumeId: number) {
  try {
    const [target] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)));
    if (!target) {
      return null;
    }
    await db.update(resumes).set({ isPrimary: false }).where(eq(resumes.userId, userId));
    const [updated] = await db
      .update(resumes)
      .set({ isPrimary: true })
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('setPrimaryResume', error);
  }
}

export async function deleteResumeRecord(userId: number, resumeId: number) {
  try {
    const [deleted] = await db
      .delete(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    wrapDbError('deleteResumeRecord', error);
  }
}

export async function updateJobPreferencesRecord(
  userId: number,
  data: {
    preferredTitles: string[];
    technicalSkills: string[];
    minExperienceYears: number;
    maxExperienceYears: number | null;
    minSalary: number | null;
    expectedSalary: number | null;
    currency: string;
    preferredLocations: string[];
    workModes: string[];
    noticePeriodDays: number | null;
    employmentTypes: string[];
    excludedCompanies: string[];
    excludedKeywords: string[];
  },
) {
  try {
    const [prefs] = await db
      .insert(jobPreferences)
      .values({
        userId,
        preferredTitles: data.preferredTitles,
        technicalSkills: data.technicalSkills,
        minExperienceYears: data.minExperienceYears.toFixed(1),
        maxExperienceYears: data.maxExperienceYears !== null ? data.maxExperienceYears.toFixed(1) : null,
        minSalary: data.minSalary !== null ? data.minSalary.toFixed(2) : null,
        expectedSalary: data.expectedSalary !== null ? data.expectedSalary.toFixed(2) : null,
        currency: data.currency,
        preferredLocations: data.preferredLocations,
        workModes: data.workModes,
        noticePeriodDays: data.noticePeriodDays,
        employmentTypes: data.employmentTypes,
        excludedCompanies: data.excludedCompanies,
        excludedKeywords: data.excludedKeywords,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: jobPreferences.userId,
        set: {
          preferredTitles: data.preferredTitles,
          technicalSkills: data.technicalSkills,
          minExperienceYears: data.minExperienceYears.toFixed(1),
          maxExperienceYears: data.maxExperienceYears !== null ? data.maxExperienceYears.toFixed(1) : null,
          minSalary: data.minSalary !== null ? data.minSalary.toFixed(2) : null,
          expectedSalary: data.expectedSalary !== null ? data.expectedSalary.toFixed(2) : null,
          currency: data.currency,
          preferredLocations: data.preferredLocations,
          workModes: data.workModes,
          noticePeriodDays: data.noticePeriodDays,
          employmentTypes: data.employmentTypes,
          excludedCompanies: data.excludedCompanies,
          excludedKeywords: data.excludedKeywords,
          updatedAt: new Date(),
        },
      })
      .returning();
    return prefs;
  } catch (error) {
    wrapDbError('updateJobPreferencesRecord', error);
  }
}

export async function updatePriorityConfigsRecord(
  userId: number,
  configs: Array<{
    priorityLevel: 'P1' | 'P2' | 'P3';
    label: string;
    minMatchScore: number;
    skillWeight: number;
    experienceWeight: number;
    salaryWeight: number;
    locationWeight: number;
    roleWeight: number;
  }>,
) {
  try {
    const saved = [];
    for (const cfg of configs) {
      const [row] = await db
        .insert(priorityConfigs)
        .values({
          userId,
          priorityLevel: cfg.priorityLevel,
          label: cfg.label,
          minMatchScore: cfg.minMatchScore.toFixed(2),
          skillWeight: cfg.skillWeight.toFixed(2),
          experienceWeight: cfg.experienceWeight.toFixed(2),
          salaryWeight: cfg.salaryWeight.toFixed(2),
          locationWeight: cfg.locationWeight.toFixed(2),
          roleWeight: cfg.roleWeight.toFixed(2),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [priorityConfigs.userId, priorityConfigs.priorityLevel],
          set: {
            label: cfg.label,
            minMatchScore: cfg.minMatchScore.toFixed(2),
            skillWeight: cfg.skillWeight.toFixed(2),
            experienceWeight: cfg.experienceWeight.toFixed(2),
            salaryWeight: cfg.salaryWeight.toFixed(2),
            locationWeight: cfg.locationWeight.toFixed(2),
            roleWeight: cfg.roleWeight.toFixed(2),
            updatedAt: new Date(),
          },
        })
        .returning();
      saved.push(row);
    }
    return saved;
  } catch (error) {
    wrapDbError('updatePriorityConfigsRecord', error);
  }
}

async function getCandidateScoringContext(userId: number) {
  const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
  const [prefs] = await db.select().from(jobPreferences).where(eq(jobPreferences.userId, userId));
  const userResumes = await db
    .select()
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.isPrimary), desc(resumes.uploadedAt));
  const primaryResume = userResumes[0] ?? null;
  const rulesRaw = await db.select().from(priorityConfigs).where(eq(priorityConfigs.userId, userId));
  const [schedule] = await db
    .select()
    .from(discoverySchedules)
    .where(eq(discoverySchedules.userId, userId));

  const combinedSkills = Array.from(
    new Set([
      ...(prefs?.technicalSkills ?? []),
      ...(primaryResume?.parsedData?.skills ?? []),
    ]),
  );

  const rules: PriorityRule[] = rulesRaw.map((row) => ({
    priorityLevel: row.priorityLevel as 'P1' | 'P2' | 'P3',
    minMatchScore: Number(row.minMatchScore),
    skillWeight: Number(row.skillWeight),
    experienceWeight: Number(row.experienceWeight),
    salaryWeight: Number(row.salaryWeight),
    locationWeight: Number(row.locationWeight),
    roleWeight: Number(row.roleWeight),
  }));

  const experienceYears = Number(
    profile?.totalExperienceYears || primaryResume?.parsedData?.totalExperienceYears || 0,
  );

  return {
    primaryResume,
    schedule,
    rules,
    candidate: {
      skills: combinedSkills,
      experienceYears: Number.isFinite(experienceYears) ? experienceYears : 0,
      currentTitle: profile?.currentTitle || primaryResume?.parsedData?.currentTitle || '',
      preferredTitles: prefs?.preferredTitles ?? [],
      preferredLocations: prefs?.preferredLocations ?? [],
      workModes: prefs?.workModes ?? [],
      minSalary: prefs?.minSalary !== null && prefs?.minSalary !== undefined ? Number(prefs.minSalary) : null,
      expectedSalary:
        prefs?.expectedSalary !== null && prefs?.expectedSalary !== undefined
          ? Number(prefs.expectedSalary)
          : profile?.expectedSalary !== null && profile?.expectedSalary !== undefined
            ? Number(profile.expectedSalary)
            : null,
      excludedCompanies: prefs?.excludedCompanies ?? [],
      excludedKeywords: prefs?.excludedKeywords ?? [],
    },
  };
}

export async function scoreAndPersistJob(userId: number, jobId: number, notifyIfHighPriority: boolean) {
  try {
    const [job] = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.userId, userId)));
    if (!job) {
      return null;
    }

    const { primaryResume, schedule, rules, candidate } = await getCandidateScoringContext(userId);
    const result = computeDeterministicMatch(
      candidate,
      {
        title: job.title,
        companyName: job.companyName,
        location: job.location,
        workMode: job.workMode,
        minExperienceYears: job.minExperienceYears !== null ? Number(job.minExperienceYears) : null,
        maxExperienceYears: job.maxExperienceYears !== null ? Number(job.maxExperienceYears) : null,
        minSalary: job.minSalary !== null ? Number(job.minSalary) : null,
        maxSalary: job.maxSalary !== null ? Number(job.maxSalary) : null,
        description: job.description,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
      },
      rules,
    );

    const [match] = await db
      .insert(jobMatches)
      .values({
        userId,
        jobId: job.id,
        resumeId: primaryResume?.id ?? null,
        matchScore: result.matchScore.toFixed(2),
        skillScore: result.skillScore.toFixed(2),
        experienceScore: result.experienceScore.toFixed(2),
        salaryScore: result.salaryScore.toFixed(2),
        locationScore: result.locationScore.toFixed(2),
        roleScore: result.roleScore.toFixed(2),
        priorityLevel: result.priorityLevel,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        explanation: result.explanation,
        isExcluded: result.isExcluded,
        exclusionReason: result.exclusionReason,
        evaluatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [jobMatches.userId, jobMatches.jobId],
        set: {
          resumeId: primaryResume?.id ?? null,
          matchScore: result.matchScore.toFixed(2),
          skillScore: result.skillScore.toFixed(2),
          experienceScore: result.experienceScore.toFixed(2),
          salaryScore: result.salaryScore.toFixed(2),
          locationScore: result.locationScore.toFixed(2),
          roleScore: result.roleScore.toFixed(2),
          priorityLevel: result.priorityLevel,
          matchedSkills: result.matchedSkills,
          missingSkills: result.missingSkills,
          explanation: result.explanation,
          isExcluded: result.isExcluded,
          exclusionReason: result.exclusionReason,
          evaluatedAt: new Date(),
        },
      })
      .returning();

    if (notifyIfHighPriority && !result.isExcluded && result.priorityLevel && schedule?.isActive) {
      const minThreshold = PRIORITY_ORDER[schedule.minNotificationPriority] ?? 3;
      const actualLevel = PRIORITY_ORDER[result.priorityLevel] ?? 0;
      if (actualLevel >= minThreshold) {
        await db.insert(notifications).values({
          userId,
          jobId: job.id,
          notificationType: 'HIGH_PRIORITY_MATCH',
          title: `${result.priorityLevel} match: ${job.title}`,
          message: `${job.companyName} scored ${result.matchScore}/100 against your active profile and priority weights.`,
          priorityLevel: result.priorityLevel,
        });
      }
    }

    return match;
  } catch (error) {
    wrapDbError('scoreAndPersistJob', error);
  }
}

export async function rescoreAllUserJobs(userId: number) {
  try {
    const userJobs = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.userId, userId));
    for (const item of userJobs) {
      await scoreAndPersistJob(userId, item.id, false);
    }
    return userJobs.length;
  } catch (error) {
    wrapDbError('rescoreAllUserJobs', error);
  }
}

export async function createOrUpdateJob(
  userId: number,
  portalId: number,
  payload: {
    externalJobId: string;
    title: string;
    companyName: string;
    location: string;
    workMode: string;
    employmentType: string;
    minExperienceYears: number | null;
    maxExperienceYears: number | null;
    minSalary: number | null;
    maxSalary: number | null;
    currency: string;
    description: string;
    requiredSkills: string[];
    preferredSkills: string[];
    applyUrl: string;
    sourceType: string;
  },
) {
  try {
    const [job] = await db
      .insert(jobs)
      .values({
        userId,
        portalId,
        externalJobId: payload.externalJobId,
        title: payload.title,
        companyName: payload.companyName,
        location: payload.location,
        workMode: payload.workMode,
        employmentType: payload.employmentType,
        minExperienceYears: payload.minExperienceYears !== null ? payload.minExperienceYears.toFixed(1) : null,
        maxExperienceYears: payload.maxExperienceYears !== null ? payload.maxExperienceYears.toFixed(1) : null,
        minSalary: payload.minSalary !== null ? payload.minSalary.toFixed(2) : null,
        maxSalary: payload.maxSalary !== null ? payload.maxSalary.toFixed(2) : null,
        currency: payload.currency,
        description: payload.description,
        requiredSkills: payload.requiredSkills,
        preferredSkills: payload.preferredSkills,
        applyUrl: payload.applyUrl,
        sourceType: payload.sourceType,
      })
      .onConflictDoUpdate({
        target: [jobs.userId, jobs.portalId, jobs.externalJobId],
        set: {
          title: payload.title,
          companyName: payload.companyName,
          location: payload.location,
          workMode: payload.workMode,
          employmentType: payload.employmentType,
          minExperienceYears: payload.minExperienceYears !== null ? payload.minExperienceYears.toFixed(1) : null,
          maxExperienceYears: payload.maxExperienceYears !== null ? payload.maxExperienceYears.toFixed(1) : null,
          minSalary: payload.minSalary !== null ? payload.minSalary.toFixed(2) : null,
          maxSalary: payload.maxSalary !== null ? payload.maxSalary.toFixed(2) : null,
          currency: payload.currency,
          description: payload.description,
          requiredSkills: payload.requiredSkills,
          preferredSkills: payload.preferredSkills,
          applyUrl: payload.applyUrl,
        },
      })
      .returning();

    const match = await scoreAndPersistJob(userId, job.id, true);
    return { job, match };
  } catch (error) {
    wrapDbError('createOrUpdateJob', error);
  }
}

export async function listUserJobsWithMatches(userId: number) {
  try {
    const portalsList = await ensurePortalsSeeded();
    const portalMap = new Map(portalsList.map((p) => [p.id, p]));
    const jobRows = await db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, userId))
      .orderBy(desc(jobs.discoveredAt));
    const matchRows = await db.select().from(jobMatches).where(eq(jobMatches.userId, userId));
    const matchMap = new Map(matchRows.map((m) => [m.jobId, m]));
    const appRows = await db.select().from(applications).where(eq(applications.userId, userId));
    const appMap = new Map(appRows.map((a) => [a.jobId, a]));

    return jobRows
      .map((job) => ({
        ...job,
        portal: portalMap.get(job.portalId) ?? null,
        match: matchMap.get(job.id) ?? null,
        application: appMap.get(job.id) ?? null,
      }))
      .sort((a, b) => Number(b.match?.matchScore ?? 0) - Number(a.match?.matchScore ?? 0));
  } catch (error) {
    wrapDbError('listUserJobsWithMatches', error);
  }
}

export async function deleteJobRecord(userId: number, jobId: number) {
  try {
    const [deleted] = await db
      .delete(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    wrapDbError('deleteJobRecord', error);
  }
}

export async function saveSemanticAnalysis(userId: number, jobId: number, analysis: SemanticAnalysisData) {
  try {
    const [updated] = await db
      .update(jobMatches)
      .set({ semanticAnalysis: analysis, evaluatedAt: new Date() })
      .where(and(eq(jobMatches.userId, userId), eq(jobMatches.jobId, jobId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('saveSemanticAnalysis', error);
  }
}

export async function upsertApplicationRecord(
  userId: number,
  jobId: number,
  input: {
    status: ApplicationStatus;
    resumeId?: number | null;
    notes?: string;
    userConfirmedSubmission?: boolean;
    changeReason?: string;
  },
) {
  try {
    const [job] = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.userId, userId)));
    if (!job) {
      return null;
    }

    const [existing] = await db
      .select()
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));

    const isApplying = input.status === 'APPLIED';
    const confirmed = isApplying
      ? Boolean(input.userConfirmedSubmission ?? existing?.userConfirmedSubmission)
      : Boolean(input.userConfirmedSubmission ?? existing?.userConfirmedSubmission ?? false);

    if (isApplying && !confirmed) {
      throw new Error('EXPLICIT_CONFIRMATION_REQUIRED');
    }

    if (!existing) {
      const [created] = await db
        .insert(applications)
        .values({
          userId,
          jobId,
          resumeId: input.resumeId ?? null,
          status: input.status,
          notes: input.notes ?? '',
          userConfirmedSubmission: confirmed,
          appliedAt: isApplying ? new Date() : null,
        })
        .returning();

      await db.insert(applicationStatusHistory).values({
        applicationId: created.id,
        previousStatus: null,
        newStatus: input.status,
        changeReason: input.changeReason ?? 'Added to application tracker',
      });

      return created;
    }

    const [updated] = await db
      .update(applications)
      .set({
        status: input.status,
        resumeId: input.resumeId !== undefined ? input.resumeId : existing.resumeId,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        userConfirmedSubmission: confirmed,
        appliedAt: isApplying && !existing.appliedAt ? new Date() : existing.appliedAt,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, existing.id))
      .returning();

    if (existing.status !== input.status) {
      await db.insert(applicationStatusHistory).values({
        applicationId: existing.id,
        previousStatus: existing.status,
        newStatus: input.status,
        changeReason: input.changeReason ?? 'Status updated by user',
      });
    }

    return updated;
  } catch (error) {
    if (error instanceof Error && error.message === 'EXPLICIT_CONFIRMATION_REQUIRED') {
      throw error;
    }
    wrapDbError('upsertApplicationRecord', error);
  }
}

export async function listApplicationsWithDetails(userId: number) {
  try {
    const portalsList = await ensurePortalsSeeded();
    const portalMap = new Map(portalsList.map((p) => [p.id, p]));
    const appRows = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.updatedAt));

    if (appRows.length === 0) {
      return [];
    }

    const appIds = appRows.map((a) => a.id);
    const jobIds = appRows.map((a) => a.jobId);

    const jobRows = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.userId, userId), inArray(jobs.id, jobIds)));
    const jobMap = new Map(jobRows.map((j) => [j.id, j]));

    const matchRows = await db
      .select()
      .from(jobMatches)
      .where(and(eq(jobMatches.userId, userId), inArray(jobMatches.jobId, jobIds)));
    const matchMap = new Map(matchRows.map((m) => [m.jobId, m]));

    const historyRows = await db
      .select()
      .from(applicationStatusHistory)
      .where(inArray(applicationStatusHistory.applicationId, appIds))
      .orderBy(desc(applicationStatusHistory.changedAt));

    const answerRows = await db
      .select()
      .from(screeningAnswers)
      .where(inArray(screeningAnswers.applicationId, appIds))
      .orderBy(desc(screeningAnswers.createdAt));

    return appRows.map((app) => {
      const job = jobMap.get(app.jobId) ?? null;
      return {
        ...app,
        job: job ? { ...job, portal: portalMap.get(job.portalId) ?? null } : null,
        match: matchMap.get(app.jobId) ?? null,
        history: historyRows.filter((h) => h.applicationId === app.id),
        screeningAnswers: answerRows.filter((a) => a.applicationId === app.id),
      };
    });
  } catch (error) {
    wrapDbError('listApplicationsWithDetails', error);
  }
}

export async function createScreeningAnswerRecord(
  userId: number,
  applicationId: number,
  questionText: string,
  generatedAnswer: string,
) {
  try {
    const [app] = await db
      .select()
      .from(applications)
      .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)));
    if (!app) {
      return null;
    }
    const [created] = await db
      .insert(screeningAnswers)
      .values({ applicationId, questionText, generatedAnswer })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('createScreeningAnswerRecord', error);
  }
}

export async function updateScreeningAnswerRecord(
  userId: number,
  answerId: number,
  userEditedAnswer: string,
) {
  try {
    const [existing] = await db
      .select({ id: screeningAnswers.id, applicationId: screeningAnswers.applicationId })
      .from(screeningAnswers)
      .where(eq(screeningAnswers.id, answerId));
    if (!existing) {
      return null;
    }
    const [ownerApp] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(and(eq(applications.id, existing.applicationId), eq(applications.userId, userId)));
    if (!ownerApp) {
      return null;
    }
    const [updated] = await db
      .update(screeningAnswers)
      .set({ userEditedAnswer, updatedAt: new Date() })
      .where(eq(screeningAnswers.id, answerId))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('updateScreeningAnswerRecord', error);
  }
}

export async function updateScheduleRecord(
  userId: number,
  data: {
    cronExpression: string;
    timezone: string;
    dailySummaryEnabled: boolean;
    minNotificationPriority: 'P1' | 'P2' | 'P3';
    isActive: boolean;
  },
) {
  try {
    const [schedule] = await db
      .insert(discoverySchedules)
      .values({
        userId,
        ...data,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: discoverySchedules.userId,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning();
    return schedule;
  } catch (error) {
    wrapDbError('updateScheduleRecord', error);
  }
}

export async function listUserNotifications(userId: number) {
  try {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(100);
  } catch (error) {
    wrapDbError('listUserNotifications', error);
  }
}

export async function markNotificationRead(userId: number, notificationId: number) {
  try {
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('markNotificationRead', error);
  }
}

export async function markAllNotificationsRead(userId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  } catch (error) {
    wrapDbError('markAllNotificationsRead', error);
  }
}

export async function generateDailySummaryNotification(userId: number) {
  try {
    const jobsList = await listUserJobsWithMatches(userId);
    const appsList = await db.select().from(applications).where(eq(applications.userId, userId));

    const p1Count = jobsList.filter((j) => j.match?.priorityLevel === 'P1' && !j.match.isExcluded).length;
    const p2Count = jobsList.filter((j) => j.match?.priorityLevel === 'P2' && !j.match.isExcluded).length;
    const readyCount = appsList.filter((a) => a.status === 'READY_TO_APPLY').length;
    const interviewCount = appsList.filter((a) => a.status === 'INTERVIEW').length;

    const [created] = await db
      .insert(notifications)
      .values({
        userId,
        notificationType: 'DAILY_SUMMARY',
        title: `Daily summary: ${p1Count} P1 & ${p2Count} P2 opportunities`,
        message: `${jobsList.length} tracked jobs across your portal adapters. ${readyCount} ready to apply, ${interviewCount} in interview stage.`,
        priorityLevel: p1Count > 0 ? 'P1' : p2Count > 0 ? 'P2' : 'P3',
      })
      .returning();

    await db
      .update(discoverySchedules)
      .set({ lastRunAt: new Date(), updatedAt: new Date() })
      .where(eq(discoverySchedules.userId, userId));

    return created;
  } catch (error) {
    wrapDbError('generateDailySummaryNotification', error);
  }
}

export async function buildCandidateFactsText(userId: number, resumeId?: number | null): Promise<string> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
  const userResumes = await db
    .select()
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.isPrimary), desc(resumes.uploadedAt));
  const chosen = resumeId
    ? userResumes.find((r) => r.id === resumeId) ?? userResumes[0]
    : userResumes[0];

  const lines: string[] = [
    `Name: ${user?.fullName || ''}`,
    `Email: ${user?.email || ''}`,
    `Current Title: ${profile?.currentTitle || chosen?.parsedData?.currentTitle || ''}`,
    `Location: ${profile?.location || chosen?.parsedData?.location || ''}`,
    `Experience Years: ${profile?.totalExperienceYears || chosen?.parsedData?.totalExperienceYears || 0}`,
    `Notice Period (days): ${profile?.noticePeriodDays ?? 'Not specified'}`,
    `Expected Salary: ${profile?.expectedSalary ? `${profile.currency} ${profile.expectedSalary}` : 'Not specified'}`,
    `Summary: ${profile?.summary || chosen?.parsedData?.summary || ''}`,
  ];

  if (chosen?.parsedData) {
    lines.push(`Skills: ${chosen.parsedData.skills.join(', ')}`);
    if (chosen.parsedData.experiences.length > 0) {
      lines.push(
        `Experience Entries: ${chosen.parsedData.experiences
          .map((exp) => `${exp.jobTitle} at ${exp.companyName} (${exp.startDate} - ${exp.isCurrent ? 'Present' : exp.endDate}): ${exp.description}`)
          .join(' | ')}`,
      );
    }
    if (chosen.parsedData.projects.length > 0) {
      lines.push(
        `Projects: ${chosen.parsedData.projects
          .map((proj) => `${proj.title} [${proj.techStack.join(', ')}]: ${proj.description}`)
          .join(' | ')}`,
      );
    }
  } else if (chosen?.rawText) {
    lines.push(`Resume Excerpt: ${chosen.rawText.slice(0, 6000)}`);
  }

  return lines.join('\n');
}
