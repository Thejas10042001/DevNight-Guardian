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


test("paginates open issues and normalizes missing labels", async () => {
  const originalFetch = globalThis.fetch;
  const requestedPages: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    requestedPages.push(url.searchParams.get("page") ?? "");
    const page = Number(url.searchParams.get("page"));
    const items = page === 1
      ? Array.from({ length: 100 }, (_, index) => ({
          number: index + 1,
          title: "Issue " + (index + 1),
          html_url: "https://github.com/owner/repo/issues/" + (index + 1),
          labels: [{ name: "bug" }]
        }))
      : [{
          number: 101,
          title: "Issue 101",
          html_url: "https://github.com/owner/repo/issues/101"
        }];
    return new Response(JSON.stringify(items), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  }) as typeof fetch;

  try {
    const issues = await new GitHubClient("test-token").listOpenIssues("owner/repo");
    assert.equal(issues.length, 101);
    assert.deepEqual(requestedPages, ["1", "2"]);
    assert.deepEqual(issues[100]?.labels, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects malformed repository names before making a request", async () => {
  const github = new GitHubClient("test-token");
  await assert.rejects(github.listOpenIssues("not-a-repository"), /owner\/name format/);
});

test("validates repository names before search and file reads", async () => {
  const github = new GitHubClient("test-token");
  await assert.rejects(github.searchRepositoryFiles("owner/repo?redirect=evil", "src"), /owner\/name format/);
  await assert.rejects(github.readRepositoryFile("owner/repo#fragment", "src/main.ts"), /owner\/name format/);
});
