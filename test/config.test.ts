import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

test("loads a valid configuration with safe defaults", () => {
  const config = loadConfig({
    GITHUB_TOKEN: "test-token",
    TARGET_REPOSITORY: "owner/repo"
  });
  assert.equal(config.targetRepository, "owner/repo");
  assert.equal(config.pollIntervalMs, 900_000);
  assert.equal(config.maxRuntimeHours, 6);
});

test("rejects a missing token", () => {
  assert.throws(() => loadConfig({ TARGET_REPOSITORY: "owner/repo" }), /GITHUB_TOKEN is required/);
});

test("rejects malformed repository names", () => {
  assert.throws(() => loadConfig({
    GITHUB_TOKEN: "test-token",
    TARGET_REPOSITORY: "not-a-repository"
  }), /owner\/name format/);
});

test("rejects non-positive polling intervals", () => {
  assert.throws(() => loadConfig({
    GITHUB_TOKEN: "test-token",
    TARGET_REPOSITORY: "owner/repo",
    POLL_INTERVAL_MS: "0"
  }), /POLL_INTERVAL_MS must be a positive number/);
});
