import type { GitHubIssue } from "./github.js";

export type IssuePriority = "critical" | "high" | "normal" | "low";

export interface IssueSummary {
  number: number;
  title: string;
  url: string;
  priority: IssuePriority;
  labels: string[];
  updatedAt: string;
  bodyPreview: string;
}

const rules: Array<{ priority: IssuePriority; pattern: RegExp }> = [
  { priority: "critical", pattern: /security vulnerability|data loss|production outage|remote code execution/i },
  { priority: "high", pattern: /crash|regression|broken|cannot|can't|failure|blocking/i },
  { priority: "low", pattern: /documentation|typo|chore|minor|enhancement/i }
];

export function classifyIssue(issue: GitHubIssue): IssueSummary {
  const searchable = [issue.title, ...issue.labels.map(label => label.name)].join(" ");
  const matched = rules.find(rule => rule.pattern.test(searchable));

  return {
    number: issue.number,
    title: issue.title,
    url: issue.html_url,
    priority: matched?.priority ?? "normal",
    labels: issue.labels.map(label => label.name),
    updatedAt: issue.updated_at,
    bodyPreview: (issue.body ?? "").replace(/\\s+/g, " ").trim().slice(0, 1200)
  };
}

export function summarizeIssues(issues: GitHubIssue[]): IssueSummary[] {
  const rank: Record<IssuePriority, number> = { critical: 0, high: 1, normal: 2, low: 3 };
  return issues.map(classifyIssue).sort((a, b) =>
    rank[a.priority] - rank[b.priority] || b.updatedAt.localeCompare(a.updatedAt)
  );
}
