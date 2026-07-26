import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseInitiativeCsvText } from "../app/import/initiativeCsv";

test("maps the initiative master without governance columns", async () => {
  const csv = await readFile(
    new URL("../public/sample-initiatives-timeline.csv", import.meta.url),
    "utf8",
  );
  const result = parseInitiativeCsvText(csv);

  assert.deepEqual(result.errors, []);
  assert.equal(result.rowCount, 8);
  assert.equal(result.dataset?.initiatives.length, 8);
  assert.equal(result.dataset?.initiatives[0].key, "ASE-101");
  assert.equal(result.dataset?.initiatives[0].startDate, "01-Mar-26");
  assert.equal(result.dataset?.initiatives[0].forecastDate, "18-Dec-26");
  assert.equal(result.dataset?.initiatives[0].timelineStatus, "Active");
  assert.ok(result.dataset?.initiatives.every((item) => item.theme));
});

test("rejects invalid initiative health and progress", () => {
  const csv = [
    "issue_key,summary,theme,owner,health,stage,progress,start_date,target_date,forecast_date,timeline_status,status_note,data_as_of",
    "ASE-001,Invalid initiative,Growth,Owner,Unknown,Build,120,01-Jan-27,31-Dec-26,not-a-date,Moving,,26 July 2026",
  ].join("\n");
  const result = parseInitiativeCsvText(csv);

  assert.equal(result.dataset, null);
  assert.ok(result.errors.some((message) => message.includes("health")));
  assert.ok(result.errors.some((message) => message.includes("progress")));
  assert.ok(result.errors.some((message) => message.includes("forecast_date")));
  assert.ok(result.errors.some((message) => message.includes("timeline_status")));
});
