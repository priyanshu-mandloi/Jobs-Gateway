export function safeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatSalaryRange(
  min: string | null,
  max: string | null,
  currency: string,
): string {
  const minVal = min !== null && min !== '' ? Number(min) : null;
  const maxVal = max !== null && max !== '' ? Number(max) : null;
  if (minVal === null && maxVal === null) {
    return 'Not disclosed';
  }
  const fmt = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  });
  if (minVal !== null && maxVal !== null) {
    return `${currency} ${fmt.format(minVal)} – ${fmt.format(maxVal)}`;
  }
  if (minVal !== null) {
    return `${currency} ${fmt.format(minVal)}+`;
  }
  return `Up to ${currency} ${fmt.format(maxVal!)}`;
}

export function formatDateTime(raw: string | null): string {
  if (!raw) {
    return 'Never';
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    return raw;
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function splitCommaList(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export function joinCommaList(items: string[] | undefined): string {
  return (items ?? []).join(', ');
}
