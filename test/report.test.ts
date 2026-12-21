import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeMorningReport } from "../src/report.js";

test("writes an India-time report with explicit verification boundaries", async () => {
  const directory = await mkdtemp(join(tmpdir(), "devnight-report-"));
  const output = join(directory, "latest.md");
  try {
    await writeMorningReport({
      runId: "run-1",
      repository: "owner/repo",
      generatedAt: "2026-12-22T03:00:00.000Z",
      completedCycles: 2,
      issues: [{
        number: 1,
        title: "Production outage",
        url: "https://github.com/owner/repo/issues/1",
        priority: "critical",
        labels: [],
        updatedAt: "2026-12-22T02:00:00.000Z",
        bodyPreview: ""
      }],
      scoutReport: "Scout output",
      maintenancePlan: "Plan output"
    }, output);
    const report = await readFile(output, "utf8");
    assert.match(report, /Asia\/Kolkata/);
    assert.match(report, /CRITICAL|Critical/);
    assert.match(report, /does not claim that code was changed/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
