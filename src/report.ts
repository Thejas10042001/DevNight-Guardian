import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { IssueSummary } from "./classify.js";

export interface MorningReportInput {
  runId: string;
  repository: string;
  generatedAt: string;
  completedCycles: number;
  issues: IssueSummary[];
  scoutReport: string;
  maintenancePlan: string;
}

function countPriority(issues: IssueSummary[], priority: IssueSummary["priority"]): number {
  return issues.filter(issue => issue.priority === priority).length;
}

export async function writeMorningReport(
  input: MorningReportInput,
  outputPath = "reports/latest.md"
): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });
  const generated = new Date(input.generatedAt);
  const localTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Kolkata"
  }).format(generated);

  const issueLines = input.issues.length
    ? input.issues.map(issue => `- #${issue.number} [${issue.priority.toUpperCase()}] ${issue.title} — ${issue.url}`).join("\n")
    : "- No open issues were found.";

  const markdown = [
    "# DevNight Guardian — Morning Report",
    "",
    `- Generated: ${localTime} (Asia/Kolkata)`,
    `- Run ID: ${input.runId}`,
    `- Repository: ${input.repository}`,
    `- Completed monitoring cycles: ${input.completedCycles}`,
    `- Open issues: ${input.issues.length}`,
    `- Critical: ${countPriority(input.issues, "critical")}`,
    `- High: ${countPriority(input.issues, "high")}`,
    `- Normal: ${countPriority(input.issues, "normal")}`,
    `- Low: ${countPriority(input.issues, "low")}`,
    "",
    "## Issue overview",
    "",
    issueLines,
    "",
    "## Repository Scout",
    "",
    input.scoutReport,
    "",
    "## Maintenance Worker",
    "",
    input.maintenancePlan,
    "",
    "## Verification status",
    "",
    "This report records agent analysis only. It does not claim that code was changed, tests passed, a SonarQube gate passed, or a pull request was created.",
    ""
  ].join("\n");

  await writeFile(outputPath, markdown, { encoding: "utf8", mode: 0o600 });
}
