import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  commitmentReliability,
  latestTeamSnapshots,
} from "../app/data/teamMetrics";
import { parseTeamMetricsCsvText } from "../app/import/teamMetricsCsv";

test("maps the agnostic team sample into weekly snapshots", async () => {
  const csv = await readFile(
    new URL("../public/sample-team-weekly-metrics.csv", import.meta.url),
    "utf8",
  );
  const result = parseTeamMetricsCsvText(csv);

  assert.deepEqual(result.errors, []);
  assert.equal(result.rowCount, 18);
  assert.equal(result.teamCount, 6);
  assert.equal(result.dataset?.snapshots.length, 18);

  const current = latestTeamSnapshots(result.dataset?.snapshots ?? []);
  assert.equal(current.length, 6);
  assert.ok(current.some((team) => team.teamCategory === "Technology"));
  assert.ok(current.some((team) => team.teamCategory === "Change"));
  assert.ok(current.some((team) => team.teamCategory === "Operations"));
  assert.ok(current.some((team) => team.teamCategory === "Corporate"));

  const digitalSales = current.find((team) => team.teamId === "T-TECH-01");
  assert.equal(digitalSales && commitmentReliability(digitalSales), 83);
});

test("rejects invalid load and negative team values", () => {
  const csv = [
    "team_id,team_name,team_category,work_model,work_unit,period_start,period_end,planned_items,completed_planned_items,unplanned_completed_items,active_items,blocked_items,overdue_items,returned_items,load_status,outcome_confidence,data_as_of",
    "TEAM-1,Team One,Operations,Service,work item,2026-07-20,2026-07-26,10,8,2,4,-1,0,0,Busy,High,26 July 2026",
  ].join("\n");
  const result = parseTeamMetricsCsvText(csv);

  assert.equal(result.dataset, null);
  assert.ok(result.errors.some((message) => message.includes("blocked_items")));
  assert.ok(result.errors.some((message) => message.includes("load_status")));
});
