import Papa from "papaparse";
import type {
  Health,
  Initiative,
  InitiativeMasterDataset,
  Lifecycle,
  TimelineStatus,
} from "../data/portfolio";
import { parseDashboardDate } from "../lib/dateUtils";

type CsvRow = Record<string, string>;

export type InitiativeImportResult = {
  dataset: InitiativeMasterDataset | null;
  errors: string[];
  warnings: string[];
  rowCount: number;
};

const requiredHeaders = [
  "issue_key",
  "summary",
  "theme",
  "owner",
  "health",
  "stage",
  "progress",
  "start_date",
  "target_date",
  "forecast_date",
  "timeline_status",
  "status_note",
  "data_as_of",
];
const allowedHealth: Health[] = ["On Track", "Attention", "Critical"];
const allowedLifecycle: Lifecycle[] = [
  "Discovery",
  "Plan & Design",
  "Pre-Build Gate",
  "Build",
  "Pre-Launch Gate",
  "Launch",
  "Monitor & Refine",
];
const allowedTimelineStatus: TimelineStatus[] = [
  "Not Started",
  "Active",
  "Complete",
  "On Hold",
];

function normalizeHeader(header: string) {
  return header.trim().toLowerCase().replaceAll(" ", "_");
}

export function parseInitiativeCsvText(
  csvText: string,
  fallbackDataAsOf = "Imported initiative snapshot",
): InitiativeImportResult {
  const parsed = Papa.parse<CsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
  });
  const errors = parsed.errors.map(
    (error) => `CSV row ${(error.row ?? 0) + 2}: ${error.message}`,
  );
  const warnings: string[] = [];
  const headers = parsed.meta.fields ?? [];
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length) {
    errors.push(`Missing required columns: ${missingHeaders.join(", ")}.`);
  }

  const initiatives: Initiative[] = [];
  const seenKeys = new Set<string>();
  let dataAsOf = "";

  parsed.data.forEach((rawRow, index) => {
    const row = Object.fromEntries(
      Object.entries(rawRow).map(([key, value]) => [
        normalizeHeader(key),
        String(value ?? "").trim(),
      ]),
    );
    const rowNumber = index + 2;
    requiredHeaders
      .filter((field) => field !== "status_note")
      .forEach((field) => {
        if (!row[field]) errors.push(`Row ${rowNumber}: ${field} is required.`);
      });

    if (seenKeys.has(row.issue_key)) {
      errors.push(`Row ${rowNumber}: duplicate issue_key ${row.issue_key}.`);
    }
    seenKeys.add(row.issue_key);

    const progress = Number(row.progress);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      errors.push(`Row ${rowNumber}: progress must be a number from 0 to 100.`);
    }
    if (!allowedHealth.includes(row.health as Health)) {
      errors.push(`Row ${rowNumber}: health must be ${allowedHealth.join(", ")}.`);
    }
    if (!allowedLifecycle.includes(row.stage as Lifecycle)) {
      errors.push(`Row ${rowNumber}: stage must be ${allowedLifecycle.join(", ")}.`);
    }
    ["start_date", "target_date", "forecast_date"].forEach((field) => {
      if (row[field] && !parseDashboardDate(row[field])) {
        errors.push(
          `Row ${rowNumber}: ${field} must use DD-MMM-YY, DD MMM YYYY or YYYY-MM-DD.`,
        );
      }
    });
    if (
      row.timeline_status &&
      !allowedTimelineStatus.includes(row.timeline_status as TimelineStatus)
    ) {
      errors.push(
        `Row ${rowNumber}: timeline_status must be ${allowedTimelineStatus.join(", ")}.`,
      );
    }
    const startDate = parseDashboardDate(row.start_date);
    const forecastDate = parseDashboardDate(row.forecast_date);
    if (startDate && forecastDate && forecastDate < startDate) {
      errors.push(`Row ${rowNumber}: forecast_date cannot be before start_date.`);
    }
    if (!dataAsOf && row.data_as_of) dataAsOf = row.data_as_of;

    const rowHasErrors = errors.some((message) =>
      message.startsWith(`Row ${rowNumber}:`),
    );
    if (!rowHasErrors) {
      initiatives.push({
        key: row.issue_key,
        name: row.summary,
        theme: row.theme,
        owner: row.owner,
        health: row.health as Health,
        stage: row.stage as Lifecycle,
        progress,
        startDate: row.start_date,
        targetDate: row.target_date,
        forecastDate: row.forecast_date,
        timelineStatus: row.timeline_status as TimelineStatus,
        trend: [progress, progress],
        statusNote: row.status_note || "No management commentary provided.",
      });
    }
  });

  if (!initiatives.length) errors.push("The file must contain at least one valid initiative.");
  if (initiatives.some((initiative) => !initiative.statusNote)) {
    warnings.push("Some initiatives have no management commentary.");
  }

  return {
    dataset:
      errors.length === 0
        ? { dataAsOf: dataAsOf || fallbackDataAsOf, initiatives }
        : null,
    errors,
    warnings,
    rowCount: parsed.data.length,
  };
}

export async function parseInitiativeCsv(
  file: File,
): Promise<InitiativeImportResult> {
  const csvText = await file.text();
  return parseInitiativeCsvText(csvText, file.name);
}
