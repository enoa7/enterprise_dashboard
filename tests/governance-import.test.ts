import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseGovernanceCsvText } from "../app/import/governanceCsv";

const initiativeKeys = new Set([
  "ASE-101",
  "ASE-102",
  "ASE-103",
  "ASE-104",
  "ASE-105",
  "ASE-106",
  "ASE-107",
  "ASE-108",
]);

test("maps the governance master and validates initiative links", async () => {
  const csv = await readFile(
    new URL("../public/sample-governance.csv", import.meta.url),
    "utf8",
  );
  const result = parseGovernanceCsvText(csv, initiativeKeys);

  assert.deepEqual(result.errors, []);
  assert.equal(result.rowCount, 68);
  assert.equal(result.counts.risks, 3);
  assert.equal(result.counts.decisions, 3);
  assert.equal(result.counts.milestones, 6);
  assert.equal(result.counts.lifecycleGates, 56);
  assert.equal(result.dataset?.risks[0].initiativeKey, "ASE-105");
  assert.equal(result.dataset?.milestones[0].milestoneStatus, "Overdue");
  assert.equal(result.dataset?.milestones[3].milestoneType, "Gate");
  assert.equal(result.dataset?.lifecycleGates[0].stage, "Discovery");
  assert.equal(result.dataset?.lifecycleGates[3].status, "Active");
});

test("rejects a governance record linked to an unknown initiative", () => {
  const csv = [
    "issue_key,record_type,summary,initiative_key,owner,rating,due_date,urgency,days_overdue,milestone_type,planned_date,forecast_date,actual_date,milestone_status,criticality,lifecycle_stage,sequence,stage_status,confidence,variance_reason,data_as_of",
    "RSK-1,Risk,Unknown link,ASE-999,Owner,High,01-Aug-26,,,,,,,,,,,,,,26 July 2026",
  ].join("\n");
  const result = parseGovernanceCsvText(csv, initiativeKeys);

  assert.equal(result.dataset, null);
  assert.ok(result.errors.some((message) => message.includes("does not exist")));
});
