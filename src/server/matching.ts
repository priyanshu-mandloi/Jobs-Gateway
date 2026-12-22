export interface CandidateMatchContext {
  skills: string[];
  experienceYears: number;
  currentTitle: string;
  preferredTitles: string[];
  preferredLocations: string[];
  workModes: string[];
  minSalary: number | null;
  expectedSalary: number | null;
  excludedCompanies: string[];
  excludedKeywords: string[];
}

export interface JobMatchCandidate {
  title: string;
  companyName: string;
  location: string;
  workMode: string;
  minExperienceYears: number | null;
  maxExperienceYears: number | null;
  minSalary: number | null;
  maxSalary: number | null;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
}

export interface PriorityRule {
  priorityLevel: 'P1' | 'P2' | 'P3';
  minMatchScore: number;
  skillWeight: number;
  experienceWeight: number;
  salaryWeight: number;
  locationWeight: number;
  roleWeight: number;
}

export interface DeterministicMatchResult {
  matchScore: number;
  skillScore: number;
  experienceScore: number;
  salaryScore: number;
  locationScore: number;
  roleScore: number;
  priorityLevel: 'P1' | 'P2' | 'P3' | null;
  matchedSkills: string[];
  missingSkills: string[];
  isExcluded: boolean;
  exclusionReason: string;
  explanation: string;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9+#.\s-]/g, '');
}

function roundTwo(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
}

function skillMatches(candidateSkill: string, targetSkill: string): boolean {
  const c = normalizeToken(candidateSkill);
  const t = normalizeToken(targetSkill);
  if (!c || !t) {
    return false;
  }
  if (c === t) {
    return true;
  }
  if (c.length >= 3 && t.length >= 3) {
    return c.includes(t) || t.includes(c);
  }
  return false;
}

export function computeDeterministicMatch(
  candidate: CandidateMatchContext,
  job: JobMatchCandidate,
  rules: PriorityRule[],
): DeterministicMatchResult {
  const companyLower = job.companyName.toLowerCase();
  const textBlob = `${job.title} ${job.companyName} ${job.description}`.toLowerCase();

  for (const excludedCompany of candidate.excludedCompanies) {
    const trimmed = excludedCompany.trim().toLowerCase();
    if (trimmed && companyLower.includes(trimmed)) {
      return {
        matchScore: 0,
        skillScore: 0,
        experienceScore: 0,
        salaryScore: 0,
        locationScore: 0,
        roleScore: 0,
        priorityLevel: null,
        matchedSkills: [],
        missingSkills: job.requiredSkills,
        isExcluded: true,
        exclusionReason: `Excluded company rule matched: ${excludedCompany}`,
        explanation: `Automatically excluded because company matches "${excludedCompany}".`,
      };
    }
  }

  for (const keyword of candidate.excludedKeywords) {
    const trimmed = keyword.trim().toLowerCase();
    if (trimmed && textBlob.includes(trimmed)) {
      return {
        matchScore: 0,
        skillScore: 0,
        experienceScore: 0,
        salaryScore: 0,
        locationScore: 0,
        roleScore: 0,
        priorityLevel: null,
        matchedSkills: [],
        missingSkills: job.requiredSkills,
        isExcluded: true,
        exclusionReason: `Excluded keyword matched: ${keyword}`,
        explanation: `Automatically excluded because posting contains "${keyword}".`,
      };
    }
  }

  const normalizedJobSkills = Array.from(
    new Set([...job.requiredSkills, ...job.preferredSkills].map((s) => s.trim()).filter(Boolean)),
  );
  const reqSet = Array.from(new Set(job.requiredSkills.map((s) => s.trim()).filter(Boolean)));
  const prefSet = Array.from(new Set(job.preferredSkills.map((s) => s.trim()).filter(Boolean)));

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of normalizedJobSkills) {
    const matched = candidate.skills.some((userSkill) => skillMatches(userSkill, skill));
    if (matched) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  let skillScore = 60;
  if (reqSet.length > 0 || prefSet.length > 0) {
    const reqHits = reqSet.filter((req) =>
      candidate.skills.some((userSkill) => skillMatches(userSkill, req)),
    ).length;
    const prefHits = prefSet.filter((pref) =>
      candidate.skills.some((userSkill) => skillMatches(userSkill, pref)),
    ).length;
    const reqRatio = reqSet.length > 0 ? reqHits / reqSet.length : 1;
    const prefRatio = prefSet.length > 0 ? prefHits / prefSet.length : reqRatio;
    skillScore = (reqRatio * 0.8 + prefRatio * 0.2) * 100;
  }

  let experienceScore = 75;
  const userExp = candidate.experienceYears;
  if (job.minExperienceYears !== null || job.maxExperienceYears !== null) {
    const minExp = job.minExperienceYears ?? 0;
    const maxExp = job.maxExperienceYears ?? minExp + 4;
    if (userExp >= minExp && userExp <= maxExp) {
      experienceScore = 100;
    } else if (userExp < minExp) {
      const gap = minExp - userExp;
      experienceScore = Math.max(20, 100 - gap * 22);
    } else {
      const excess = userExp - maxExp;
      experienceScore = Math.max(55, 100 - excess * 8);
    }
  }

  let salaryScore = 75;
  const targetMinSalary = candidate.minSalary;
  const jobMaxSalary = job.maxSalary ?? job.minSalary;
  if (targetMinSalary !== null && jobMaxSalary !== null && targetMinSalary > 0) {
    if (jobMaxSalary >= targetMinSalary) {
      salaryScore = 100;
      if (candidate.expectedSalary && jobMaxSalary < candidate.expectedSalary) {
        salaryScore = 82;
      }
    } else {
      const ratio = jobMaxSalary / targetMinSalary;
      salaryScore = Math.max(10, ratio * 100);
    }
  }

  let locationScore = 70;
  const jobLoc = job.location.toLowerCase();
  const modeMatch =
    candidate.workModes.length === 0 ||
    candidate.workModes.some((mode) => mode.toUpperCase() === job.workMode.toUpperCase());
  const locMatch =
    job.workMode.toUpperCase() === 'REMOTE' ||
    candidate.preferredLocations.length === 0 ||
    candidate.preferredLocations.some((loc) => jobLoc.includes(loc.trim().toLowerCase()));

  if (modeMatch && locMatch) {
    locationScore = 100;
  } else if (modeMatch || locMatch) {
    locationScore = 65;
  } else {
    locationScore = 30;
  }

  const titleTargets = Array.from(
    new Set([candidate.currentTitle, ...candidate.preferredTitles].map((t) => t.trim().toLowerCase()).filter(Boolean)),
  );
  let roleScore = 70;
  if (titleTargets.length > 0) {
    const jobTitleWords = job.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
    let bestOverlap = 0;
    for (const target of titleTargets) {
      if (job.title.toLowerCase().includes(target) || target.includes(job.title.toLowerCase())) {
        bestOverlap = 1;
        break;
      }
      const targetWords = target.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
      if (targetWords.length > 0) {
        const hits = targetWords.filter((w) => jobTitleWords.includes(w)).length;
        bestOverlap = Math.max(bestOverlap, hits / targetWords.length);
      }
    }
    roleScore = Math.max(25, bestOverlap * 100);
  }

  const primaryRule =
    rules.find((rule) => rule.priorityLevel === 'P1') ??
    rules[0] ?? {
      priorityLevel: 'P1',
      minMatchScore: 80,
      skillWeight: 0.35,
      experienceWeight: 0.2,
      salaryWeight: 0.15,
      locationWeight: 0.15,
      roleWeight: 0.15,
    };

  const totalWeight =
    primaryRule.skillWeight +
    primaryRule.experienceWeight +
    primaryRule.salaryWeight +
    primaryRule.locationWeight +
    primaryRule.roleWeight;
  const divisor = totalWeight > 0 ? totalWeight : 1;

  const weightedScore =
    (skillScore * primaryRule.skillWeight +
      experienceScore * primaryRule.experienceWeight +
      salaryScore * primaryRule.salaryWeight +
      locationScore * primaryRule.locationWeight +
      roleScore * primaryRule.roleWeight) /
    divisor;

  const matchScore = roundTwo(weightedScore);

  const sortedRules = [...rules].sort((a, b) => b.minMatchScore - a.minMatchScore);
  let priorityLevel: 'P1' | 'P2' | 'P3' | null = null;
  for (const rule of sortedRules) {
    if (matchScore >= rule.minMatchScore) {
      priorityLevel = rule.priorityLevel;
      break;
    }
  }

  const summaryParts = [
    `Skills ${Math.round(skillScore)}% (${matchedSkills.length}/${normalizedJobSkills.length || 0})`,
    `Experience ${Math.round(experienceScore)}%`,
    `Salary ${Math.round(salaryScore)}%`,
    `Location ${Math.round(locationScore)}%`,
    `Role ${Math.round(roleScore)}%`,
  ];

  const missingNote =
    missingSkills.length > 0 ? ` Missing: ${missingSkills.slice(0, 6).join(', ')}.` : '';

  return {
    matchScore,
    skillScore: roundTwo(skillScore),
    experienceScore: roundTwo(experienceScore),
    salaryScore: roundTwo(salaryScore),
    locationScore: roundTwo(locationScore),
    roleScore: roundTwo(roleScore),
    priorityLevel,
    matchedSkills,
    missingSkills,
    isExcluded: false,
    exclusionReason: '',
    explanation: `Weighted score ${matchScore}/100. ${summaryParts.join(' · ')}.${missingNote}`,
  };
}
