import test from "node:test";
import assert from "node:assert/strict";
import { classifyIssue, summarizeIssues } from "../src/classify.js";
import type { GitHubIssue } from "../src/github.js";

const issue = (number: number, title: string, labels: string[] = []): GitHubIssue => ({
  number,
  title,
  html_url: `https://github.com/example/project/issues/${number}`,
  state: "open",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-02T00:00:00Z",
  labels: labels.map(name => ({ name }))
});

test("classifies a production security issue as critical", () => {
  assert.equal(classifyIssue(issue(1, "Security vulnerability in parser")).priority, "critical");
});

test("classifies a crash as high priority", () => {
  assert.equal(classifyIssue(issue(2, "Application crash on startup")).priority, "high");
});

test("normalizes and bounds issue body previews", () => {
  const result = classifyIssue(issue(9, "Question", []));
  assert.equal(result.bodyPreview, "");
  const withBody = classifyIssue({ ...issue(10, "Question"), body: "  first\n\n second   line " });
  assert.equal(withBody.bodyPreview, "first second line");
});

test("defaults an unrecognized issue to normal", () => {
  assert.equal(classifyIssue(issue(3, "Add configurable theme")).priority, "normal");
});

test("sorts issues by priority before recency", () => {
  const result = summarizeIssues([
    issue(1, "Add documentation"),
    issue(2, "Production outage"),
    issue(3, "Crash on launch")
  ]);
  assert.deepEqual(result.map(item => item.priority), ["critical", "high", "low"]);
});
