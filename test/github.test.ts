import test from "node:test";
import assert from "node:assert/strict";
import { GitHubClient } from "../src/github.js";

test("blocks environment and credential files before making a request", async () => {
  const github = new GitHubClient("test-token");
  await assert.rejects(
    github.readRepositoryFile("owner/repo", ".env"),
    /not allowed/
  );
  await assert.rejects(
    github.readRepositoryFile("owner/repo", "config/.env.production"),
    /not allowed/
  );
  await assert.rejects(
    github.readRepositoryFile("owner/repo", "secrets/service-account.json"),
    /not allowed/
  );
  await assert.rejects(
    github.readRepositoryFile("owner/repo", "../src/main.ts"),
    /not allowed/
  );
});

test("rejects attempts to search for environment files", async () => {
  const github = new GitHubClient("test-token");
  await assert.rejects(
    github.searchRepositoryFiles("owner/repo", ".env"),
    /non-empty source-file search term/
  );
});
