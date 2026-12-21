import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RunPersistence } from "../src/persistence.js";

test("persists checkpoints and appends run events", async () => {
  const directory = await mkdtemp(join(tmpdir(), "devnight-guardian-"));
  try {
    const persistence = new RunPersistence(directory);
    const checkpoint = {
      schemaVersion: 1 as const,
      runId: "run-test",
      startedAt: "2026-12-22T00:00:00.000Z",
      lastCompletedAt: "2026-12-22T00:01:00.000Z",
      completedCycles: 1,
      lastIssueNumbers: [12, 13]
    };
    await persistence.saveCheckpoint(checkpoint);
    assert.deepEqual(await persistence.loadCheckpoint(), checkpoint);

    await persistence.appendEvent({
      timestamp: checkpoint.lastCompletedAt,
      runId: checkpoint.runId,
      event: "test_cycle",
      details: { issueCount: 2 }
    });
    const events = await readFile(join(directory, "events.jsonl"), "utf8");
    assert.equal(events.trim().split("\n").length, 1);
    assert.match(events, /test_cycle/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
