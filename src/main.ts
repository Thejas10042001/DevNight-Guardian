import "dotenv/config";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { loadConfig } from "./config.js";
import { GitHubClient } from "./github.js";
import { RunPersistence } from "./persistence.js";
import { summarizeIssues } from "./classify.js";
import { runOmegaCycle } from "./omega-runtime.js";
import { writeMorningReport } from "./report.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const github = new GitHubClient(config.githubToken);
  const persistence = new RunPersistence();
  const storedCheckpoint = await persistence.loadCheckpoint();
  const storedStart = storedCheckpoint ? Date.parse(storedCheckpoint.startedAt) : Number.NaN;
  if (storedCheckpoint && !Number.isFinite(storedStart)) {
    throw new Error("Checkpoint start time is invalid.");
  }
  const storedDeadline = storedCheckpoint
    ? storedStart + config.maxRuntimeHours * 60 * 60 * 1000
    : 0;
  const previous = storedCheckpoint && Date.now() < storedDeadline ? storedCheckpoint : null;

  if (storedCheckpoint && !previous) {
    await persistence.appendEvent({
      timestamp: new Date().toISOString(),
      runId: storedCheckpoint.runId,
      event: "run_window_expired",
      details: { completedCycles: storedCheckpoint.completedCycles }
    });
  }

  const runId = previous?.runId ?? randomUUID();
  const startedAt = previous?.startedAt ?? new Date().toISOString();
  const deadline = Date.parse(startedAt) + config.maxRuntimeHours * 60 * 60 * 1000;
  if (!Number.isFinite(deadline)) throw new Error("Checkpoint start time is invalid.");

  let completedCycles = previous?.completedCycles ?? 0;
  let lastIssueNumbers = previous?.lastIssueNumbers ?? [];

  await persistence.appendEvent({
    timestamp: new Date().toISOString(),
    runId,
    event: previous ? "run_resumed" : "run_started",
    details: { completedCycles }
  });

  // Save the run identity before any network or model work, so a hard crash
  // during the first cycle does not silently start a new six-hour window.
  await persistence.saveCheckpoint({
    schemaVersion: 1,
    runId,
    startedAt,
    lastCompletedAt: previous?.lastCompletedAt ?? startedAt,
    completedCycles,
    lastIssueNumbers
  });

  const shutdown = new AbortController();
  const stop = () => shutdown.abort();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  try {
    while (!shutdown.signal.aborted && Date.now() < deadline) {
      const issues = await github.listOpenIssues(config.targetRepository, shutdown.signal);
      const summary = summarizeIssues(issues);
      lastIssueNumbers = summary.map(issue => issue.number);

      const omega = await runOmegaCycle(config.omegaModel, config.targetRepository, JSON.stringify(summary), github);
      completedCycles += 1;

      await persistence.appendEvent({
        timestamp: new Date().toISOString(),
        runId,
        event: "agent_cycle_completed",
        details: {
          cycle: completedCycles,
          issueCount: summary.length,
          criticalCount: summary.filter(issue => issue.priority === "critical").length,
          highCount: summary.filter(issue => issue.priority === "high").length,
          omegaScout: "completed",
          omegaMaintenancePlan: "completed"
        }
      });

      await writeMorningReport({
        runId,
        repository: config.targetRepository,
        generatedAt: new Date().toISOString(),
        completedCycles,
        issues: summary,
        scoutReport: omega.scoutReport,
        maintenancePlan: omega.maintenancePlan
      });

      await persistence.saveCheckpoint({
        schemaVersion: 1,
        runId,
        startedAt,
        lastCompletedAt: new Date().toISOString(),
        completedCycles,
        lastIssueNumbers
      });

      console.log(JSON.stringify({
        runId,
        cycle: completedCycles,
        targetRepository: config.targetRepository,
        openIssues: summary.length,
        priorities: summary.reduce<Record<string, number>>((counts, issue) => {
          counts[issue.priority] = (counts[issue.priority] ?? 0) + 1;
          return counts;
        }, {}),
        scoutReport: omega.scoutReport,
        maintenancePlan: omega.maintenancePlan
      }));

      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await delay(Math.min(config.pollIntervalMs, remaining), undefined, { signal: shutdown.signal }).catch(() => undefined);
    }
  } finally {
    await persistence.appendEvent({
      timestamp: new Date().toISOString(),
      runId,
      event: "run_stopped",
      details: { completedCycles }
    });
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
  }
}

main().catch(error => {
  const message = error instanceof Error ? error.message : "Unknown runtime failure";
  console.error(`DevNight Guardian stopped: ${message}`);
  process.exitCode = 1;
});
