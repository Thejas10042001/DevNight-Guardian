import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkpointIsActive, RunPersistence } from "../src/persistence.js";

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


test("recognizes a checkpoint inside its runtime window", () => {
  const checkpoint = {
    schemaVersion: 1 as const,
    runId: "active-run",
    startedAt: "2026-12-22T00:00:00.000Z",
    lastCompletedAt: "2026-12-22T00:30:00.000Z",
    completedCycles: 2,
    lastIssueNumbers: [1, 2]
  };
  assert.equal(checkpointIsActive(checkpoint, Date.parse("2026-12-22T05:59:59.000Z"), 6), true);
});

test("expires a checkpoint at the six-hour boundary", () => {
  const checkpoint = {
    schemaVersion: 1 as const,
    runId: "expired-run",
    startedAt: "2026-12-22T00:00:00.000Z",
    lastCompletedAt: "2026-12-22T01:00:00.000Z",
    completedCycles: 1,
    lastIssueNumbers: []
  };
  assert.equal(checkpointIsActive(checkpoint, Date.parse("2026-12-22T06:00:00.000Z"), 6), false);
});

test("rejects a malformed checkpoint timestamp", () => {
  const checkpoint = {
    schemaVersion: 1 as const,
    runId: "bad-run",
    startedAt: "not-a-date",
    lastCompletedAt: "2026-12-22T01:00:00.000Z",
    completedCycles: 0,
    lastIssueNumbers: []
  };
  assert.throws(() => checkpointIsActive(checkpoint), /Checkpoint start time is invalid/);
});


test("rejects checkpoints with invalid cycle counts or issue numbers", async () => {
  const directory = await mkdtemp(join(tmpdir(), "devnight-guardian-invalid-"));
  try {
    const persistence = new RunPersistence(directory);
    const invalid = {
      schemaVersion: 1 as const,
      runId: "invalid-run",
      startedAt: "2026-12-22T00:00:00.000Z",
      lastCompletedAt: "2026-12-22T00:01:00.000Z",
      completedCycles: -1,
      lastIssueNumbers: [12]
    };
    await assert.rejects(
      () => persistence.saveCheckpoint(invalid),
      /unsupported or invalid shape/
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects checkpoints whose completion timestamp precedes their start", async () => {
  const checkpoint = {
    schemaVersion: 1 as const,
    runId: "time-order-run",
    startedAt: "2026-12-22T01:00:00.000Z",
    lastCompletedAt: "2026-12-22T00:59:00.000Z",
    completedCycles: 1,
    lastIssueNumbers: []
  };
  assert.throws(
    () => checkpointIsActive(checkpoint),
    /completion time cannot be earlier/
  );
});

test("rejects malformed issue numbers in a checkpoint", () => {
  const checkpoint = {
    schemaVersion: 1 as const,
    runId: "bad-issues-run",
    startedAt: "2026-12-22T00:00:00.000Z",
    lastCompletedAt: "2026-12-22T00:01:00.000Z",
    completedCycles: 1,
    lastIssueNumbers: [1, 0, -2]
  };
  assert.throws(
    () => checkpointIsActive(checkpoint),
    /unsupported or invalid shape/
  );
});
