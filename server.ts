import 'dotenv/config';
import express, { type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  APPLICATION_STATUSES,
  buildCandidateFactsText,
  createOrUpdateJob,
  createResumeRecord,
  createScreeningAnswerRecord,
  deleteJobRecord,
  deleteResumeRecord,
  ensurePortalsSeeded,
  generateDailySummaryNotification,
  getProfileBundle,
  listApplicationsWithDetails,
  listUserJobsWithMatches,
  listUserNotifications,
  listUserResumes,
  markAllNotificationsRead,
  markNotificationRead,
  rescoreAllUserJobs,
  saveSemanticAnalysis,
  setPrimaryResume,
  syncUserAccount,
  updateJobPreferencesRecord,
  updatePriorityConfigsRecord,
  updateScheduleRecord,
  updateScreeningAnswerRecord,
  updateUserProfileRecord,
  upsertApplicationRecord,
} from './src/db/service.ts';
import {
  detectPortalAdapterFromUrl,
  getPortalAdapterByCode,
  portalAdapters,
} from './src/server/portals.ts';
import {
  analyzeMatchWithAI,
  extractJobDescriptionWithAI,
  generateScreeningAnswerWithAI,
  parseResumeWithAI,
} from './src/server/ai.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '12mb' }));

async function resolveCurrentUser(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? '';
  const name = typeof req.user!.name === 'string' ? req.user!.name : '';
  return syncUserAccount(uid, email, name);
}

function sendError(res: Response, status: number, message: string) {
  res.status(status).json({ error: message });
}

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const optionalNumber = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
}, z.number().min(0).nullable());

const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(150),
  phone: z.string().trim().max(40).default(''),
  location: z.string().trim().max(150).default(''),
  currentTitle: z.string().trim().max(150).default(''),
  totalExperienceYears: z.coerce.number().min(0).max(60),
  currentSalary: optionalNumber,
  expectedSalary: optionalNumber,
  currency: z.string().trim().min(3).max(3).default('INR'),
  noticePeriodDays: z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().int().min(0).max(365).nullable()),
  linkedinUrl: z.string().trim().max(500).default(''),
  githubUrl: z.string().trim().max(500).default(''),
  portfolioUrl: z.string().trim().max(500).default(''),
  summary: z.string().trim().max(4000).default(''),
});

const preferencesSchema = z.object({
  preferredTitles: z.array(z.string().trim().max(120)).max(40).default([]),
  technicalSkills: z.array(z.string().trim().max(80)).max(120).default([]),
  minExperienceYears: z.coerce.number().min(0).max(60).default(0),
  maxExperienceYears: optionalNumber,
  minSalary: optionalNumber,
  expectedSalary: optionalNumber,
  currency: z.string().trim().min(3).max(3).default('INR'),
  preferredLocations: z.array(z.string().trim().max(100)).max(40).default([]),
  workModes: z.array(z.enum(['REMOTE', 'HYBRID', 'ONSITE'])).max(3).default(['REMOTE', 'HYBRID']),
  noticePeriodDays: z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().int().min(0).max(365).nullable()),
  employmentTypes: z.array(z.string().trim().max(40)).max(10).default(['FULL_TIME']),
  excludedCompanies: z.array(z.string().trim().max(120)).max(100).default([]),
  excludedKeywords: z.array(z.string().trim().max(80)).max(100).default([]),
});

const priorityItemSchema = z.object({
  priorityLevel: z.enum(['P1', 'P2', 'P3']),
  label: z.string().trim().min(1).max(60),
  minMatchScore: z.coerce.number().min(0).max(100),
  skillWeight: z.coerce.number().min(0).max(1),
  experienceWeight: z.coerce.number().min(0).max(1),
  salaryWeight: z.coerce.number().min(0).max(1),
  locationWeight: z.coerce.number().min(0).max(1),
  roleWeight: z.coerce.number().min(0).max(1),
});

const prioritiesSchema = z.object({
  configs: z.array(priorityItemSchema).min(1).max(3),
});

const resumeUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(['application/pdf', 'text/plain']).default('text/plain'),
  base64Data: z.string().max(14_000_000).optional(),
  rawText: z.string().max(100_000).optional(),
  makePrimary: z.boolean().default(true),
});

const extractJdSchema = z.object({
  rawText: z.string().trim().min(30).max(35000),
  applyUrl: z.string().trim().max(1000).optional().default(''),
});

const createJobSchema = z.object({
  portalCode: z.enum(['NAUKRI', 'INSTAHYRE', 'WELLFOUND', 'INDEED', 'APNA']),
  title: z.string().trim().min(2).max(200),
  companyName: z.string().trim().min(1).max(160),
  location: z.string().trim().max(160).default(''),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).default('HYBRID'),
  employmentType: z.string().trim().max(40).default('FULL_TIME'),
  minExperienceYears: optionalNumber,
  maxExperienceYears: optionalNumber,
  minSalary: optionalNumber,
  maxSalary: optionalNumber,
  currency: z.string().trim().min(3).max(3).default('INR'),
  description: z.string().trim().min(20).max(35000),
  requiredSkills: z.array(z.string().trim().max(80)).max(60).default([]),
  preferredSkills: z.array(z.string().trim().max(80)).max(60).default([]),
  applyUrl: z.string().trim().max(1000).default(''),
  externalJobId: z.string().trim().max(180).optional(),
});

const upsertApplicationSchema = z.object({
  jobId: z.coerce.number().int().positive(),
  status: z.enum(APPLICATION_STATUSES),
  resumeId: z.number().int().positive().nullable().optional(),
  notes: z.string().max(5000).optional(),
  userConfirmedSubmission: z.boolean().optional(),
  changeReason: z.string().max(300).optional(),
});

const screeningGenerateSchema = z.object({
  applicationId: z.coerce.number().int().positive(),
  questionText: z.string().trim().min(5).max(2000),
});

const screeningUpdateSchema = z.object({
  userEditedAnswer: z.string().trim().min(1).max(6000),
});

const scheduleSchema = z.object({
  cronExpression: z.string().trim().min(5).max(64),
  timezone: z.string().trim().min(2).max(64),
  dailySummaryEnabled: z.boolean(),
  minNotificationPriority: z.enum(['P1', 'P2', 'P3']),
  isActive: z.boolean(),
});

app.get('/api/health', (_req, res) => {
  res.json({ service: 'jobpilot-ai', status: 'UP' });
});

app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const bundle = await getProfileBundle(user.id);
    const portals = await ensurePortalsSeeded();
    res.json({ ...bundle, portals });
  } catch (error) {
    console.error('GET /api/me failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load account.');
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Please check your profile fields and try again.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const profile = await updateUserProfileRecord(user.id, parsed.data);
    await rescoreAllUserJobs(user.id);
    res.json({ profile });
  } catch (error) {
    console.error('PUT /api/profile failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to save profile.');
  }
});

app.put('/api/preferences', requireAuth, async (req: AuthRequest, res) => {
  const parsed = preferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Please check your preference values and try again.');
    return;
  }
  if (
    parsed.data.maxExperienceYears !== null &&
    parsed.data.maxExperienceYears < parsed.data.minExperienceYears
  ) {
    sendError(res, 400, 'Maximum experience must be greater than or equal to minimum experience.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const preferences = await updateJobPreferencesRecord(user.id, parsed.data);
    const rescored = await rescoreAllUserJobs(user.id);
    res.json({ preferences, rescored });
  } catch (error) {
    console.error('PUT /api/preferences failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to save preferences.');
  }
});

app.put('/api/priorities', requireAuth, async (req: AuthRequest, res) => {
  const parsed = prioritiesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Invalid priority configuration.');
    return;
  }
  for (const cfg of parsed.data.configs) {
    const sum =
      cfg.skillWeight +
      cfg.experienceWeight +
      cfg.salaryWeight +
      cfg.locationWeight +
      cfg.roleWeight;
    if (Math.abs(sum - 1) > 0.015) {
      sendError(res, 400, `${cfg.priorityLevel} weights must sum to 1.00 (currently ${sum.toFixed(2)}).`);
      return;
    }
  }
  try {
    const user = await resolveCurrentUser(req);
    const priorities = await updatePriorityConfigsRecord(user.id, parsed.data.configs);
    const rescored = await rescoreAllUserJobs(user.id);
    res.json({ priorities, rescored });
  } catch (error) {
    console.error('PUT /api/priorities failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to save priorities.');
  }
});

app.get('/api/resumes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const items = await listUserResumes(user.id);
    res.json({ resumes: items });
  } catch (error) {
    console.error('GET /api/resumes failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load resumes.');
  }
});

app.post('/api/resumes/parse', requireAuth, async (req: AuthRequest, res) => {
  const parsed = resumeUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Invalid resume upload payload.');
    return;
  }
  if (!parsed.data.base64Data && !parsed.data.rawText?.trim()) {
    sendError(res, 400, 'Provide either a PDF file or resume text.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const { parsed: structured, extractedText } = await parseResumeWithAI({
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      base64Data: parsed.data.base64Data,
      rawText: parsed.data.rawText,
    });
    const approxBytes = parsed.data.base64Data
      ? Math.floor((parsed.data.base64Data.length * 3) / 4)
      : Buffer.byteLength(parsed.data.rawText ?? '', 'utf8');

    const created = await createResumeRecord(user.id, {
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      fileSizeBytes: approxBytes,
      rawText: extractedText,
      parsedData: structured,
      makePrimary: parsed.data.makePrimary,
    });
    await rescoreAllUserJobs(user.id);
    res.status(201).json({ resume: created });
  } catch (error) {
    console.error('POST /api/resumes/parse failed:', error);
    sendError(res, 502, error instanceof Error ? error.message : 'Failed to parse resume with AI.');
  }
});

app.patch('/api/resumes/:id/primary', requireAuth, async (req: AuthRequest, res) => {
  const resumeId = parseId(req.params.id);
  if (!resumeId) {
    sendError(res, 400, 'Invalid resume ID.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const updated = await setPrimaryResume(user.id, resumeId);
    if (!updated) {
      sendError(res, 404, 'Resume not found.');
      return;
    }
    await rescoreAllUserJobs(user.id);
    res.json({ resume: updated });
  } catch (error) {
    console.error('PATCH /api/resumes/:id/primary failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to update primary resume.');
  }
});

app.delete('/api/resumes/:id', requireAuth, async (req: AuthRequest, res) => {
  const resumeId = parseId(req.params.id);
  if (!resumeId) {
    sendError(res, 400, 'Invalid resume ID.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const deleted = await deleteResumeRecord(user.id, resumeId);
    if (!deleted) {
      sendError(res, 404, 'Resume not found.');
      return;
    }
    await rescoreAllUserJobs(user.id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/resumes/:id failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to delete resume.');
  }
});

app.get('/api/portals', requireAuth, async (_req, res) => {
  try {
    const portals = await ensurePortalsSeeded();
    const adapterMeta = portalAdapters.map((adapter) => ({
      portalCode: adapter.definition.portalCode,
      displayName: adapter.definition.displayName,
      hostPatterns: adapter.definition.hostPatterns,
      integrationMode: adapter.definition.integrationMode,
      baseUrl: adapter.definition.baseUrl,
    }));
    res.json({ portals, adapters: adapterMeta });
  } catch (error) {
    console.error('GET /api/portals failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load portals.');
  }
});

app.post('/api/jobs/extract', requireAuth, async (req: AuthRequest, res) => {
  const parsed = extractJdSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Please paste at least 30 characters of the job description.');
    return;
  }
  try {
    const extracted = await extractJobDescriptionWithAI(parsed.data.rawText);
    const detectedAdapter = parsed.data.applyUrl
      ? detectPortalAdapterFromUrl(parsed.data.applyUrl)
      : null;
    res.json({
      extracted,
      detectedPortalCode: detectedAdapter?.definition.portalCode ?? 'NAUKRI',
    });
  } catch (error) {
    console.error('POST /api/jobs/extract failed:', error);
    sendError(res, 502, error instanceof Error ? error.message : 'AI extraction failed.');
  }
});

app.get('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const items = await listUserJobsWithMatches(user.id);
    res.json({ jobs: items });
  } catch (error) {
    console.error('GET /api/jobs failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load jobs.');
  }
});

app.post('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Please fill in the required job details (title, company, description).');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const portalsList = await ensurePortalsSeeded();
    const adapter = getPortalAdapterByCode(parsed.data.portalCode);
    const portalRow = portalsList.find((p) => p.portalCode === parsed.data.portalCode);
    if (!adapter || !portalRow) {
      sendError(res, 400, 'Unsupported portal adapter.');
      return;
    }
    const normalized = adapter.normalizeJob({
      ...parsed.data,
      sourceType: 'MANUAL_IMPORT',
    });
    const result = await createOrUpdateJob(user.id, portalRow.id, normalized);
    res.status(201).json(result);
  } catch (error) {
    console.error('POST /api/jobs failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to save job.');
  }
});

app.post('/api/jobs/rescore', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const rescored = await rescoreAllUserJobs(user.id);
    res.json({ rescored });
  } catch (error) {
    console.error('POST /api/jobs/rescore failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to rescore jobs.');
  }
});

app.post('/api/jobs/:id/analyze', requireAuth, async (req: AuthRequest, res) => {
  const jobId = parseId(req.params.id);
  if (!jobId) {
    sendError(res, 400, 'Invalid job ID.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const jobsList = await listUserJobsWithMatches(user.id);
    const entry = jobsList.find((item) => item.id === jobId);
    if (!entry || !entry.match) {
      sendError(res, 404, 'Job not found.');
      return;
    }
    const candidateSummary = await buildCandidateFactsText(user.id, entry.match.resumeId);
    const analysis = await analyzeMatchWithAI({
      candidateSummary,
      jobTitle: entry.title,
      companyName: entry.companyName,
      jobDescription: entry.description,
      deterministicSummary: entry.match.explanation,
      matchedSkills: entry.match.matchedSkills,
      missingSkills: entry.match.missingSkills,
    });
    const updatedMatch = await saveSemanticAnalysis(user.id, jobId, analysis);
    res.json({ match: updatedMatch, analysis });
  } catch (error) {
    console.error('POST /api/jobs/:id/analyze failed:', error);
    sendError(res, 502, error instanceof Error ? error.message : 'Semantic match analysis failed.');
  }
});

app.delete('/api/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
  const jobId = parseId(req.params.id);
  if (!jobId) {
    sendError(res, 400, 'Invalid job ID.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const deleted = await deleteJobRecord(user.id, jobId);
    if (!deleted) {
      sendError(res, 404, 'Job not found.');
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/jobs/:id failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to delete job.');
  }
});

app.get('/api/applications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const items = await listApplicationsWithDetails(user.id);
    res.json({ applications: items });
  } catch (error) {
    console.error('GET /api/applications failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load applications.');
  }
});

app.post('/api/applications', requireAuth, async (req: AuthRequest, res) => {
  const parsed = upsertApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Invalid application update payload.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const updated = await upsertApplicationRecord(user.id, parsed.data.jobId, parsed.data);
    if (!updated) {
      sendError(res, 404, 'Job not found.');
      return;
    }
    res.json({ application: updated });
  } catch (error) {
    if (error instanceof Error && error.message === 'EXPLICIT_CONFIRMATION_REQUIRED') {
      sendError(res, 400, 'Please confirm that you reviewed and submitted the application before marking it Applied.');
      return;
    }
    console.error('POST /api/applications failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to save application.');
  }
});

app.post('/api/screening-answers/generate', requireAuth, async (req: AuthRequest, res) => {
  const parsed = screeningGenerateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Enter a screening question (at least 5 characters).');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const apps = await listApplicationsWithDetails(user.id);
    const targetApp = apps.find((item) => item.id === parsed.data.applicationId);
    if (!targetApp || !targetApp.job) {
      sendError(res, 404, 'Application not found.');
      return;
    }
    const candidateFacts = await buildCandidateFactsText(user.id, targetApp.resumeId);
    const generatedAnswer = await generateScreeningAnswerWithAI({
      question: parsed.data.questionText,
      jobTitle: targetApp.job.title,
      companyName: targetApp.job.companyName,
      jobDescription: targetApp.job.description,
      candidateFacts,
    });
    const record = await createScreeningAnswerRecord(
      user.id,
      targetApp.id,
      parsed.data.questionText,
      generatedAnswer,
    );
    res.status(201).json({ answer: record });
  } catch (error) {
    console.error('POST /api/screening-answers/generate failed:', error);
    sendError(res, 502, error instanceof Error ? error.message : 'Failed to draft screening answer.');
  }
});

app.patch('/api/screening-answers/:id', requireAuth, async (req: AuthRequest, res) => {
  const answerId = parseId(req.params.id);
  if (!answerId) {
    sendError(res, 400, 'Invalid answer ID.');
    return;
  }
  const parsed = screeningUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Edited answer cannot be empty.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const updated = await updateScreeningAnswerRecord(
      user.id,
      answerId,
      parsed.data.userEditedAnswer,
    );
    if (!updated) {
      sendError(res, 404, 'Screening answer not found.');
      return;
    }
    res.json({ answer: updated });
  } catch (error) {
    console.error('PATCH /api/screening-answers/:id failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to update answer.');
  }
});

app.put('/api/schedule', requireAuth, async (req: AuthRequest, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'Invalid schedule settings.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const schedule = await updateScheduleRecord(user.id, parsed.data);
    res.json({ schedule });
  } catch (error) {
    console.error('PUT /api/schedule failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to update schedule.');
  }
});

app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const items = await listUserNotifications(user.id);
    res.json({ notifications: items });
  } catch (error) {
    console.error('GET /api/notifications failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to load notifications.');
  }
});

app.post('/api/notifications/daily-summary', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    const notification = await generateDailySummaryNotification(user.id);
    res.status(201).json({ notification });
  } catch (error) {
    console.error('POST /api/notifications/daily-summary failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to generate daily summary.');
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const notificationId = parseId(req.params.id);
  if (!notificationId) {
    sendError(res, 400, 'Invalid notification ID.');
    return;
  }
  try {
    const user = await resolveCurrentUser(req);
    const updated = await markNotificationRead(user.id, notificationId);
    if (!updated) {
      sendError(res, 404, 'Notification not found.');
      return;
    }
    res.json({ notification: updated });
  } catch (error) {
    console.error('PATCH /api/notifications/:id/read failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to mark notification read.');
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveCurrentUser(req);
    await markAllNotificationsRead(user.id);
    res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/notifications/read-all failed:', error);
    sendError(res, 500, error instanceof Error ? error.message : 'Failed to mark notifications read.');
  }
});

app.use('/api', (_req, res) => {
  sendError(res, 404, 'API route not found.');
});

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`JobPilot AI server listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Fatal server startup error:', error);
  process.exit(1);
});
