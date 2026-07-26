import Papa from "papaparse";
import type {
  Decision,
  GovernanceMasterDataset,
  LifecycleConfidence,
  LifecycleGate,
  Milestone,
  MilestoneCriticality,
  MilestoneStatus,
  Risk,
  TimelineStatus,
} from "../data/portfolio";
import { lifecycleSequence } from "../data/lifecycle";
import { parseDashboardDate } from "../lib/dateUtils";

type CsvRow = Record<string, string>;

export type GovernanceImportResult = {
  dataset: GovernanceMasterDataset | null;
  errors: string[];
  warnings: string[];
  rowCount: number;
  counts: {
    risks: number;
    decisions: number;
    milestones: number;
    lifecycleGates: number;
  };
};

const requiredHeaders = [
  "issue_key",
  "record_type",
  "summary",
  "initiative_key",
  "owner",
  "rating",
  "due_date",
  "urgency",
  "days_overdue",
  "milestone_type",
  "planned_date",
  "forecast_date",
  "actual_date",
  "milestone_status",
  "criticality",
  "lifecycle_stage",
  "sequence",
  "stage_status",
  "confidence",
  "variance_reason",
  "data_as_of",
];
const allowedMilestoneStatus: MilestoneStatus[] = [
  "Upcoming",
  "At Risk",
  "Overdue",
  "Complete",
];
const allowedCriticality: MilestoneCriticality[] = [
  "Critical",
  "Major",
  "Standard",
];
const allowedStageStatus: TimelineStatus[] = [
  "Not Started",
  "Active",
  "Complete",
  "On Hold",
];
const allowedConfidence: LifecycleConfidence[] = ["High", "Medium", "Low"];

function normalizeHeader(header: string) {
  return header.trim().toLowerCase().replaceAll(" ", "_");
}

export function parseGovernanceCsvText(
  csvText: string,
  initiativeKeys?: Set<string>,
  fallbackDataAsOf = "Imported governance snapshot",
): GovernanceImportResult {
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

  const risks: Risk[] = [];
  const decisions: Decision[] = [];
  const milestones: Milestone[] = [];
  const lifecycleGates: LifecycleGate[] = [];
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
    ["issue_key", "record_type", "summary", "initiative_key", "owner"].forEach(
      (field) => {
        if (!row[field]) errors.push(`Row ${rowNumber}: ${field} is required.`);
      },
    );

    if (seenKeys.has(row.issue_key)) {
      errors.push(`Row ${rowNumber}: duplicate issue_key ${row.issue_key}.`);
    }
    seenKeys.add(row.issue_key);
    if (initiativeKeys && row.initiative_key && !initiativeKeys.has(row.initiative_key)) {
      errors.push(
        `Row ${rowNumber}: initiative ${row.initiative_key} does not exist in the initiative master.`,
      );
    }
    if (!dataAsOf && row.data_as_of) dataAsOf = row.data_as_of;

    const recordType = row.record_type?.toLowerCase();
    if (recordType === "risk") {
      if (!row.due_date) errors.push(`Row ${rowNumber}: due_date is required.`);
      if (row.due_date && !parseDashboardDate(row.due_date)) {
        errors.push(`Row ${rowNumber}: due_date is not a recognised date.`);
      }
      if (!["Critical", "High"].includes(row.rating)) {
        errors.push(`Row ${rowNumber}: rating must be Critical or High.`);
      }
      const rowHasErrors = errors.some((message) =>
        message.startsWith(`Row ${rowNumber}:`),
      );
      if (!rowHasErrors) {
        risks.push({
          key: row.issue_key,
          initiativeKey: row.initiative_key,
          title: row.summary,
          rating: row.rating as Risk["rating"],
          owner: row.owner,
          due: row.due_date,
        });
      }
      return;
    }

    if (recordType === "decision") {
      if (!row.due_date) errors.push(`Row ${rowNumber}: due_date is required.`);
      if (row.due_date && !parseDashboardDate(row.due_date)) {
        errors.push(`Row ${rowNumber}: due_date is not a recognised date.`);
      }
      if (!["Overdue", "Due soon"].includes(row.urgency)) {
        errors.push(`Row ${rowNumber}: urgency must be Overdue or Due soon.`);
      }
      const rowHasErrors = errors.some((message) =>
        message.startsWith(`Row ${rowNumber}:`),
      );
      if (!rowHasErrors) {
        decisions.push({
          key: row.issue_key,
          initiativeKey: row.initiative_key,
          title: row.summary,
          owner: row.owner,
          due: row.due_date,
          urgency: row.urgency as Decision["urgency"],
        });
      }
      return;
    }

    if (recordType === "milestone") {
      [
        "milestone_type",
        "planned_date",
        "forecast_date",
        "milestone_status",
        "criticality",
      ].forEach((field) => {
        if (!row[field]) errors.push(`Row ${rowNumber}: ${field} is required.`);
      });
      ["planned_date", "forecast_date"].forEach((field) => {
        if (row[field] && !parseDashboardDate(row[field])) {
          errors.push(`Row ${rowNumber}: ${field} is not a recognised date.`);
        }
      });
      if (row.actual_date && !parseDashboardDate(row.actual_date)) {
        errors.push(`Row ${rowNumber}: actual_date is not a recognised date.`);
      }
      if (
        row.milestone_status &&
        !allowedMilestoneStatus.includes(row.milestone_status as MilestoneStatus)
      ) {
        errors.push(
          `Row ${rowNumber}: milestone_status must be ${allowedMilestoneStatus.join(", ")}.`,
        );
      }
      if (
        row.criticality &&
        !allowedCriticality.includes(row.criticality as MilestoneCriticality)
      ) {
        errors.push(
          `Row ${rowNumber}: criticality must be ${allowedCriticality.join(", ")}.`,
        );
      }
      const daysOverdue = Number(row.days_overdue);
      if (
        row.days_overdue === "" ||
        !Number.isInteger(daysOverdue) ||
        daysOverdue < 0
      ) {
        errors.push(`Row ${rowNumber}: days_overdue must be a whole number of 0 or more.`);
      }
      const rowHasErrors = errors.some((message) =>
        message.startsWith(`Row ${rowNumber}:`),
      );
      if (!rowHasErrors) {
        milestones.push({
          key: row.issue_key,
          initiativeKey: row.initiative_key,
          title: row.summary,
          owner: row.owner,
          due: row.forecast_date,
          daysOverdue,
          milestoneType: row.milestone_type,
          plannedDate: row.planned_date,
          forecastDate: row.forecast_date,
          actualDate: row.actual_date,
          milestoneStatus: row.milestone_status as MilestoneStatus,
          criticality: row.criticality as MilestoneCriticality,
        });
      }
      return;
    }

    if (recordType === "lifecycle gate") {
      [
        "lifecycle_stage",
        "sequence",
        "planned_date",
        "forecast_date",
        "stage_status",
        "confidence",
      ].forEach((field) => {
        if (!row[field]) errors.push(`Row ${rowNumber}: ${field} is required.`);
      });
      const sequence = Number(row.sequence);
      if (
        !Number.isInteger(sequence) ||
        sequence < 1 ||
        sequence > lifecycleSequence.length
      ) {
        errors.push(
          `Row ${rowNumber}: sequence must be a whole number from 1 to ${lifecycleSequence.length}.`,
        );
      }
      if (
        row.lifecycle_stage &&
        !lifecycleSequence.includes(row.lifecycle_stage as LifecycleGate["stage"])
      ) {
        errors.push(
          `Row ${rowNumber}: lifecycle_stage must be ${lifecycleSequence.join(", ")}.`,
        );
      } else if (
        sequence >= 1 &&
        sequence <= lifecycleSequence.length &&
        row.lifecycle_stage !== lifecycleSequence[sequence - 1]
      ) {
        errors.push(
          `Row ${rowNumber}: sequence ${sequence} must use lifecycle_stage ${lifecycleSequence[sequence - 1]}.`,
        );
      }
      ["planned_date", "forecast_date"].forEach((field) => {
        if (row[field] && !parseDashboardDate(row[field])) {
          errors.push(`Row ${rowNumber}: ${field} is not a recognised date.`);
        }
      });
      if (row.actual_date && !parseDashboardDate(row.actual_date)) {
        errors.push(`Row ${rowNumber}: actual_date is not a recognised date.`);
      }
      if (
        row.stage_status &&
        !allowedStageStatus.includes(row.stage_status as TimelineStatus)
      ) {
        errors.push(
          `Row ${rowNumber}: stage_status must be ${allowedStageStatus.join(", ")}.`,
        );
      }
      if (
        row.confidence &&
        !allowedConfidence.includes(row.confidence as LifecycleConfidence)
      ) {
        errors.push(
          `Row ${rowNumber}: confidence must be ${allowedConfidence.join(", ")}.`,
        );
      }
      if (row.stage_status === "Complete" && !row.actual_date) {
        errors.push(
          `Row ${rowNumber}: actual_date is required when stage_status is Complete.`,
        );
      }
      const planned = parseDashboardDate(row.planned_date);
      const forecast = parseDashboardDate(row.forecast_date);
      if (
        planned &&
        forecast &&
        planned.getTime() !== forecast.getTime() &&
        !row.variance_reason
      ) {
        errors.push(
          `Row ${rowNumber}: variance_reason is required when forecast_date differs from planned_date.`,
        );
      }
      const rowHasErrors = errors.some((message) =>
        message.startsWith(`Row ${rowNumber}:`),
      );
      if (!rowHasErrors) {
        lifecycleGates.push({
          key: row.issue_key,
          initiativeKey: row.initiative_key,
          stage: row.lifecycle_stage as LifecycleGate["stage"],
          sequence,
          owner: row.owner,
          plannedDate: row.planned_date,
          forecastDate: row.forecast_date,
          actualDate: row.actual_date,
          status: row.stage_status as TimelineStatus,
          confidence: row.confidence as LifecycleConfidence,
          varianceReason: row.variance_reason,
        });
      }
      return;
    }

    if (recordType) {
      errors.push(
        `Row ${rowNumber}: record_type must be Risk, Decision, Milestone or Lifecycle Gate.`,
      );
    }
  });

  const gatesByInitiative = new Map<string, LifecycleGate[]>();
  lifecycleGates.forEach((gate) => {
    const gates = gatesByInitiative.get(gate.initiativeKey) ?? [];
    gates.push(gate);
    gatesByInitiative.set(gate.initiativeKey, gates);
  });
  if (initiativeKeys) {
    initiativeKeys.forEach((initiativeKey) => {
      const gates = gatesByInitiative.get(initiativeKey) ?? [];
      if (gates.length !== lifecycleSequence.length) {
        errors.push(
          `Initiative ${initiativeKey}: expected ${lifecycleSequence.length} lifecycle gates but found ${gates.length}.`,
        );
        return;
      }
      const sorted = [...gates].sort((a, b) => a.sequence - b.sequence);
      const duplicateSequence = sorted.some(
        (gate, index) => index > 0 && gate.sequence === sorted[index - 1].sequence,
      );
      if (duplicateSequence) {
        errors.push(`Initiative ${initiativeKey}: lifecycle sequences must be unique.`);
      }
      ["plannedDate", "forecastDate"].forEach((field) => {
        for (let index = 1; index < sorted.length; index += 1) {
          const previous = parseDashboardDate(
            sorted[index - 1][field as "plannedDate" | "forecastDate"],
          );
          const current = parseDashboardDate(
            sorted[index][field as "plannedDate" | "forecastDate"],
          );
          if (previous && current && current < previous) {
            errors.push(
              `Initiative ${initiativeKey}: ${field} must follow lifecycle sequence.`,
            );
            break;
          }
        }
      });
      const activeCount = sorted.filter((gate) => gate.status === "Active").length;
      if (activeCount > 1) {
        errors.push(
          `Initiative ${initiativeKey}: only one lifecycle gate can be Active.`,
        );
      }
    });
  }

  if (!risks.length) warnings.push("No valid Risk rows were found.");
  if (!decisions.length) warnings.push("No valid Decision rows were found.");
  if (!milestones.length) warnings.push("No valid Milestone rows were found.");
  if (!lifecycleGates.length) warnings.push("No valid Lifecycle Gate rows were found.");

  return {
    dataset:
      errors.length === 0
        ? {
            dataAsOf: dataAsOf || fallbackDataAsOf,
            risks,
            decisions,
            milestones,
            lifecycleGates,
          }
        : null,
    errors,
    warnings,
    rowCount: parsed.data.length,
    counts: {
      risks: risks.length,
      decisions: decisions.length,
      milestones: milestones.length,
      lifecycleGates: lifecycleGates.length,
    },
  };
}

export async function parseGovernanceCsv(
  file: File,
  initiativeKeys: Set<string>,
): Promise<GovernanceImportResult> {
  const csvText = await file.text();
  return parseGovernanceCsvText(csvText, initiativeKeys, file.name);
}
