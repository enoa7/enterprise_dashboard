const monthNames = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export function parseDashboardDate(value: string): Date | null {
  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return validUtcDate(Number(year), Number(month) - 1, Number(day));
  }

  const readableMatch = trimmed.match(
    /^(\d{1,2})[-\s]([A-Za-z]{3,9})[-\s](\d{2,4})/,
  );
  if (!readableMatch) return null;

  const [, dayText, monthText, yearText] = readableMatch;
  const month = monthNames.findIndex((name) =>
    monthText.toLowerCase().startsWith(name),
  );
  if (month < 0) return null;
  const shortYear = Number(yearText);
  const year = yearText.length === 2 ? 2000 + shortYear : shortYear;
  return validUtcDate(year, month, Number(dayText));
}

function validUtcDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month &&
    date.getUTCDate() === day
    ? date
    : null;
}

export function differenceInDays(later: Date, earlier: Date) {
  return Math.round((later.getTime() - earlier.getTime()) / 86_400_000);
}

export function formatTimelineDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
