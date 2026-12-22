import { GoogleGenAI } from '@google/genai';
import type { ParsedResumeData, SemanticAnalysisData } from '../db/schema.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || !apiKey.trim()) {
    throw new Error('AI service is not configured. Please attach GEMINI_API_KEY in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseJsonResponse<T>(raw: string | undefined, fallbackLabel: string): T {
  const trimmed = raw?.trim();
  if (!trimmed) {
    throw new Error(`AI returned an empty response while ${fallbackLabel}.`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as T;
  }
}

export async function parseResumeWithAI(input: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  rawText?: string;
}): Promise<{ parsed: ParsedResumeData; extractedText: string }> {
  const ai = getClient();

  const contentBlocks = [];
  if (input.base64Data && input.mimeType === 'application/pdf') {
    contentBlocks.push({
      type: 'document' as const,
      mime_type: 'application/pdf',
      data: input.base64Data,
    });
  }

  const promptText = input.rawText
    ? `Extract structured resume information strictly from the text below for file "${input.fileName}". Never invent, assume, or fabricate skills, employers, dates, degrees, metrics, or links. Return empty strings, 0, or empty arrays when information is not explicitly present.\n\nRESUME TEXT:\n${input.rawText.slice(0, 30000)}`
    : `Extract structured resume information and plain text strictly from the attached PDF resume "${input.fileName}". Never invent, assume, or fabricate skills, employers, dates, degrees, metrics, or links. Return empty strings, 0, or empty arrays when information is not explicitly present.`;

  contentBlocks.push({ type: 'text' as const, text: promptText });

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: contentBlocks,
    system_instruction:
      'You are a strict factual resume parser. Extract only information explicitly present in the provided resume. Do not infer, exaggerate, or add any unstated skills, titles, employers, education, or achievements.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          extractedText: { type: 'string' },
          fullName: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          location: { type: 'string' },
          currentTitle: { type: 'string' },
          totalExperienceYears: { type: 'number' },
          summary: { type: 'string' },
          skills: { type: 'array', items: { type: 'string' } },
          experiences: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                companyName: { type: 'string' },
                jobTitle: { type: 'string' },
                location: { type: 'string' },
                startDate: { type: 'string' },
                endDate: { type: 'string' },
                isCurrent: { type: 'boolean' },
                description: { type: 'string' },
              },
              required: ['companyName', 'jobTitle', 'location', 'startDate', 'endDate', 'isCurrent', 'description'],
            },
          },
          educations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                institution: { type: 'string' },
                degree: { type: 'string' },
                fieldOfStudy: { type: 'string' },
                startYear: { type: 'string' },
                endYear: { type: 'string' },
                grade: { type: 'string' },
              },
              required: ['institution', 'degree', 'fieldOfStudy', 'startYear', 'endYear', 'grade'],
            },
          },
          projects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                techStack: { type: 'array', items: { type: 'string' } },
                projectUrl: { type: 'string' },
              },
              required: ['title', 'description', 'techStack', 'projectUrl'],
            },
          },
        },
        required: [
          'extractedText',
          'fullName',
          'email',
          'phone',
          'location',
          'currentTitle',
          'totalExperienceYears',
          'summary',
          'skills',
          'experiences',
          'educations',
          'projects',
        ],
      },
    },
  });

  const payload = parseJsonResponse<ParsedResumeData & { extractedText: string }>(
    interaction.output_text,
    'parsing resume',
  );

  const { extractedText, ...parsed } = payload;
  return {
    parsed: {
      ...parsed,
      totalExperienceYears: Number.isFinite(parsed.totalExperienceYears)
        ? Math.max(0, parsed.totalExperienceYears)
        : 0,
      skills: Array.from(new Set((parsed.skills ?? []).map((s) => s.trim()).filter(Boolean))),
    },
    extractedText: (input.rawText || extractedText || '').slice(0, 50000),
  };
}

export interface ExtractedJobDescription {
  title: string;
  companyName: string;
  location: string;
  workMode: 'REMOTE' | 'HYBRID' | 'ONSITE';
  employmentType: string;
  minExperienceYears: number | null;
  maxExperienceYears: number | null;
  minSalary: number | null;
  maxSalary: number | null;
  currency: string;
  requiredSkills: string[];
  preferredSkills: string[];
}

export async function extractJobDescriptionWithAI(rawText: string): Promise<ExtractedJobDescription> {
  const ai = getClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: `Extract structured fields from this job description. Return null for numbers not explicitly stated. Return empty arrays or strings when missing.\n\nJOB DESCRIPTION:\n${rawText.slice(0, 25000)}`,
    system_instruction:
      'You are an accurate job description extractor. Identify role metadata, compensation numbers, experience range, required skills, and preferred skills strictly from the source text.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          companyName: { type: 'string' },
          location: { type: 'string' },
          workMode: { type: 'string', enum: ['REMOTE', 'HYBRID', 'ONSITE'] },
          employmentType: { type: 'string' },
          minExperienceYears: { type: ['number', 'null'] },
          maxExperienceYears: { type: ['number', 'null'] },
          minSalary: { type: ['number', 'null'] },
          maxSalary: { type: ['number', 'null'] },
          currency: { type: 'string' },
          requiredSkills: { type: 'array', items: { type: 'string' } },
          preferredSkills: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'title',
          'companyName',
          'location',
          'workMode',
          'employmentType',
          'minExperienceYears',
          'maxExperienceYears',
          'minSalary',
          'maxSalary',
          'currency',
          'requiredSkills',
          'preferredSkills',
        ],
      },
    },
  });

  return parseJsonResponse<ExtractedJobDescription>(interaction.output_text, 'extracting job description');
}

export async function analyzeMatchWithAI(input: {
  candidateSummary: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  deterministicSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
}): Promise<SemanticAnalysisData> {
  const ai = getClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      `CANDIDATE FACTS:\n${input.candidateSummary}`,
      `JOB:\n${input.jobTitle} at ${input.companyName}\n${input.jobDescription.slice(0, 12000)}`,
      `BACKEND DETERMINISTIC SCORE:\n${input.deterministicSummary}`,
      `MATCHED SKILLS: ${input.matchedSkills.join(', ') || 'None'}`,
      `MISSING SKILLS: ${input.missingSkills.join(', ') || 'None'}`,
    ].join('\n\n'),
    system_instruction:
      'Provide a grounded, concise semantic match analysis explaining why the deterministic score is what it is. Never claim the candidate has skills or experience absent from CANDIDATE FACTS.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          gaps: { type: 'array', items: { type: 'string' } },
          preparationTips: { type: 'array', items: { type: 'string' } },
          roleFitNotes: { type: 'string' },
        },
        required: ['summary', 'strengths', 'gaps', 'preparationTips', 'roleFitNotes'],
      },
    },
  });

  return parseJsonResponse<SemanticAnalysisData>(interaction.output_text, 'analyzing job match');
}

export async function generateScreeningAnswerWithAI(input: {
  question: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  candidateFacts: string;
}): Promise<string> {
  const ai = getClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      `ROLE: ${input.jobTitle} at ${input.companyName}`,
      `JOB DESCRIPTION:\n${input.jobDescription.slice(0, 8000)}`,
      `VERIFIED CANDIDATE PROFILE & RESUME:\n${input.candidateFacts}`,
      `SCREENING QUESTION:\n${input.question}`,
    ].join('\n\n'),
    system_instruction:
      'Draft a clear, direct, first-person screening answer of 2 to 5 sentences strictly using verified facts from the candidate profile and resume. Never invent experience, numbers, employers, certifications, or skills. If a required fact is missing, state honestly how the candidate approaches learning it or mark the gap neutrally for the user to edit.',
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('AI returned an empty answer.');
  }
  return text;
}
