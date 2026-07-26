import Papa from "papaparse";
import type {
  OutcomeConfidence,
  TeamLoad,
  TeamMetricSnapshot,
  TeamMetricsDataset,
} from "../data/teamMetrics";

type CsvRow = Record<string, string>;

export type TeamMetricsImportResult = {
  dataset: TeamMetricsDataset | null;
  errors: string[];
  warnings: string[];
  rowCount: number;
  teamCount: number;
};

const requiredHeaders = [
  "team_id",
  "team_name",
  "team_category",
  "work_model",
  "work_unit",
  "period_start",
  "period_end",
  "planned_items",
  "completed_planned_items",
  "unplanned_completed_items",
  "active_items",
  "blocked_items",
  "overdue_items",
  "returned_items",
  "load_status",
  "outcome_confidence",
  "data_as_of",
];

const numericFields = [
  "planned_items",
  "completed_planned_items",
  "unplanned_completed_items",
  "active_items",
  "blocked_items",
  "overdue_items",
  "returned_items",
] as const;

const allowedLoad: TeamLoad[] = ["Sustainable", "Watch", "Overloaded"];
const allowedConfidence: OutcomeConfidence[] = ["High", "Medium", "Low"];

function normalizeHeader(header: string) {
  return header.trim().toLowerCase().replaceAll(" ", "_");
}

function cleanRow(row: CsvRow): CsvRow {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      normalizeHeader(key),
      String(value ?? "").trim(),
    ]),
  );
}

export function parseTeamMetricsCsvText(
  csvText: string,
  fallbackDataAsOf = "Imported team snapshot",
): TeamMetricsImportResult {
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

  const snapshots: TeamMetricSnapshot[] = [];
  const seenPeriods = new Set<string>();
  let dataAsOf = "";

  parsed.data.map(cleanRow).forEach((row, index) => {
    const rowNumber = index + 2;
    const identityFields = [
      "team_id",
      "team_name",
      "team_category",
      "work_model",
      "work_unit",
      "period_start",
      "period_end",
      "load_status",
      "outcome_confidence",
    ];
    identityFields.forEach((field) => {
      if (!row[field]) errors.push(`Row ${rowNumber}: ${field} is required.`);
    });

    const periodKey = `${row.team_id}|${row.period_end}`;
    if (seenPeriods.has(periodKey)) {
      errors.push(
        `Row ${rowNumber}: duplicate team period ${row.team_id} / ${row.period_end}.`,
      );
    }
    seenPeriods.add(periodKey);

    const values: Record<string, number> = {};
    numericFields.forEach((field) => {
      const value = Number(row[field]);
      if (
        row[field] === "" ||
        !Number.isInteger(value) ||
        value < 0
      ) {
        errors.push(`Row ${rowNumber}: ${field} must be a whole number of 0 or more.`);
      } else {
        values[field] = value;
      }
    });

    if (!allowedLoad.includes(row.load_status as TeamLoad)) {
      errors.push(
        `Row ${rowNumber}: load_status must be ${allowedLoad.join(", ")}.`,
      );
    }
    if (!allowedConfidence.includes(row.outcome_confidence as OutcomeConfidence)) {
      errors.push(
        `Row ${rowNumber}: outcome_confidence must be ${allowedConfidence.join(", ")}.`,
      );
    }
    if (row.period_start && row.period_end && row.period_start > row.period_end) {
      errors.push(`Row ${rowNumber}: period_start must not be after period_end.`);
    }
    if (!dataAsOf && row.data_as_of) dataAsOf = row.data_as_of;

    const rowHasErrors = errors.some((message) =>
      message.startsWith(`Row ${rowNumber}:`),
    );
    if (!rowHasErrors) {
      snapshots.push({
        teamId: row.team_id,
        teamName: row.team_name,
        teamCategory: row.team_category,
        workModel: row.work_model,
        workUnit: row.work_unit,
        periodStart: row.period_start,
        periodEnd: row.period_end,
        plannedItems: values.planned_items,
        completedPlannedItems: values.completed_planned_items,
        unplannedCompletedItems: values.unplanned_completed_items,
        activeItems: values.active_items,
        blockedItems: values.blocked_items,
        overdueItems: values.overdue_items,
        returnedItems: values.returned_items,
        loadStatus: row.load_status as TeamLoad,
        outcomeConfidence: row.outcome_confidence as OutcomeConfidence,
      });
    }
  });

  const teamCount = new Set(snapshots.map((snapshot) => snapshot.teamId)).size;
  if (!snapshots.length) errors.push("The file must contain at least one valid team snapshot.");
  if (teamCount < 2) {
    warnings.push("Only one team is present; portfolio comparison will be limited.");
  }

  return {
    dataset:
      errors.length === 0
        ? {
            dataAsOf: dataAsOf || fallbackDataAsOf,
            snapshots,
          }
        : null,
    errors,
    warnings,
    rowCount: parsed.data.length,
    teamCount,
  };
}

export async function parseTeamMetricsCsv(
  file: File,
): Promise<TeamMetricsImportResult> {
  const csvText = await file.text();
  const fallback = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(file.lastModified));
  return parseTeamMetricsCsvText(csvText, `${fallback} WIB`);
}
