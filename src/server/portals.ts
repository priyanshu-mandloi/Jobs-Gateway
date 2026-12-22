export type PortalCode = 'NAUKRI' | 'INSTAHYRE' | 'WELLFOUND' | 'INDEED' | 'APNA';

export interface PortalDefinition {
  portalCode: PortalCode;
  displayName: string;
  baseUrl: string;
  adapterKey: string;
  hostPatterns: string[];
  integrationMode: 'USER_AUTHORIZED_BROWSER' | 'OFFICIAL_API' | 'MANUAL_IMPORT';
}

export interface NormalizedJobInput {
  externalJobId: string;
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
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  applyUrl: string;
  sourceType: string;
}

export interface JobPortalAdapter {
  readonly definition: PortalDefinition;
  matchesUrl(url: string): boolean;
  extractExternalId(url: string, title: string, companyName: string): string;
  normalizeJob(payload: Partial<NormalizedJobInput> & { title: string; companyName: string; description: string }): NormalizedJobInput;
}

function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function slugifyId(prefix: string, input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${prefix}-${cleaned || 'role'}`;
}

function createPortalAdapter(definition: PortalDefinition): JobPortalAdapter {
  return {
    definition,
    matchesUrl(url: string): boolean {
      const safe = sanitizeUrl(url);
      if (!safe) {
        return false;
      }
      try {
        const hostname = new URL(safe).hostname.toLowerCase();
        return definition.hostPatterns.some(
          (host) => hostname === host || hostname.endsWith(`.${host}`),
        );
      } catch {
        return false;
      }
    },
    extractExternalId(url: string, title: string, companyName: string): string {
      const safe = sanitizeUrl(url);
      if (safe) {
        try {
          const parsed = new URL(safe);
          const idParam = parsed.searchParams.get('jk') || parsed.searchParams.get('jobId') || parsed.searchParams.get('id');
          if (idParam) {
            return slugifyId(definition.portalCode.toLowerCase(), idParam);
          }
          const segment = parsed.pathname.split('/').filter(Boolean).pop();
          if (segment && segment.length >= 4) {
            return slugifyId(definition.portalCode.toLowerCase(), segment);
          }
        } catch {
          return slugifyId(definition.portalCode.toLowerCase(), `${companyName}-${title}`);
        }
      }
      return slugifyId(definition.portalCode.toLowerCase(), `${companyName}-${title}`);
    },
    normalizeJob(payload): NormalizedJobInput {
      const applyUrl = sanitizeUrl(payload.applyUrl ?? '');
      const workMode =
        payload.workMode === 'REMOTE' || payload.workMode === 'HYBRID' || payload.workMode === 'ONSITE'
          ? payload.workMode
          : 'HYBRID';
      const externalJobId =
        payload.externalJobId?.trim() ||
        this.extractExternalId(applyUrl, payload.title, payload.companyName);
      return {
        externalJobId,
        title: payload.title.trim(),
        companyName: payload.companyName.trim(),
        location: (payload.location ?? '').trim(),
        workMode,
        employmentType: (payload.employmentType ?? 'FULL_TIME').trim().toUpperCase(),
        minExperienceYears:
          typeof payload.minExperienceYears === 'number' && Number.isFinite(payload.minExperienceYears)
            ? Math.max(0, payload.minExperienceYears)
            : null,
        maxExperienceYears:
          typeof payload.maxExperienceYears === 'number' && Number.isFinite(payload.maxExperienceYears)
            ? Math.max(0, payload.maxExperienceYears)
            : null,
        minSalary:
          typeof payload.minSalary === 'number' && Number.isFinite(payload.minSalary)
            ? Math.max(0, payload.minSalary)
            : null,
        maxSalary:
          typeof payload.maxSalary === 'number' && Number.isFinite(payload.maxSalary)
            ? Math.max(0, payload.maxSalary)
            : null,
        currency: (payload.currency ?? 'INR').trim().toUpperCase().slice(0, 3) || 'INR',
        description: payload.description.trim(),
        requiredSkills: Array.from(
          new Set((payload.requiredSkills ?? []).map((skill) => skill.trim()).filter(Boolean)),
        ),
        preferredSkills: Array.from(
          new Set((payload.preferredSkills ?? []).map((skill) => skill.trim()).filter(Boolean)),
        ),
        applyUrl,
        sourceType: payload.sourceType ?? 'MANUAL_IMPORT',
      };
    },
  };
}

export const PORTAL_DEFINITIONS: PortalDefinition[] = [
  {
    portalCode: 'NAUKRI',
    displayName: 'Naukri',
    baseUrl: 'https://www.naukri.com',
    adapterKey: 'naukriAdapter',
    hostPatterns: ['naukri.com'],
    integrationMode: 'USER_AUTHORIZED_BROWSER',
  },
  {
    portalCode: 'INSTAHYRE',
    displayName: 'Instahyre',
    baseUrl: 'https://www.instahyre.com',
    adapterKey: 'instahyreAdapter',
    hostPatterns: ['instahyre.com'],
    integrationMode: 'USER_AUTHORIZED_BROWSER',
  },
  {
    portalCode: 'WELLFOUND',
    displayName: 'Wellfound',
    baseUrl: 'https://wellfound.com',
    adapterKey: 'wellfoundAdapter',
    hostPatterns: ['wellfound.com', 'angel.co'],
    integrationMode: 'USER_AUTHORIZED_BROWSER',
  },
  {
    portalCode: 'INDEED',
    displayName: 'Indeed',
    baseUrl: 'https://www.indeed.com',
    adapterKey: 'indeedAdapter',
    hostPatterns: ['indeed.com', 'in.indeed.com'],
    integrationMode: 'USER_AUTHORIZED_BROWSER',
  },
  {
    portalCode: 'APNA',
    displayName: 'Apna Jobs',
    baseUrl: 'https://apna.co',
    adapterKey: 'apnaAdapter',
    hostPatterns: ['apna.co'],
    integrationMode: 'USER_AUTHORIZED_BROWSER',
  },
];

export const portalAdapters: JobPortalAdapter[] = PORTAL_DEFINITIONS.map(createPortalAdapter);

export function getPortalAdapterByCode(code: string): JobPortalAdapter | null {
  const normalized = code.trim().toUpperCase();
  return portalAdapters.find((adapter) => adapter.definition.portalCode === normalized) ?? null;
}

export function detectPortalAdapterFromUrl(url: string): JobPortalAdapter | null {
  return portalAdapters.find((adapter) => adapter.matchesUrl(url)) ?? null;
}
