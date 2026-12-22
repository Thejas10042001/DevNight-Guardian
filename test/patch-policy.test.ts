import test from "node:test";
import assert from "node:assert/strict";
import { validatePatchProposal } from "../src/patch-policy.js";

test("accepts a small source-code proposal", () => {
  const result = validatePatchProposal({
    summary: "Handle empty issue labels",
    files: [{ path: "src/issues.ts", content: "export const labels: string[] = [];\n" }]
  });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.changedPaths, ["src/issues.ts"]);
});

test("rejects environment, workflow, lock and credential paths", () => {
  for (const path of [".env", "config/.env.production", ".github/workflows/ci.yml", "package-lock.json", "secrets/token.json"]) {
    const result = validatePatchProposal({ summary: "Unsafe", files: [{ path, content: "placeholder" }] });
    assert.equal(result.accepted, false, path);
  }
});

test("rejects traversal, absolute paths and duplicate paths", () => {
  const result = validatePatchProposal({
    summary: "Unsafe paths",
    files: [
      { path: "../src/main.ts", content: "x" },
      { path: "/src/main.ts", content: "x" },
      { path: "src/a.ts", content: "x" },
      { path: "src/a.ts", content: "y" }
    ]
  });
  assert.equal(result.accepted, false);
  assert.ok(result.reasons.some(reason => reason.includes("Unsafe")));
  assert.ok(result.reasons.some(reason => reason.includes("Duplicate")));
});

test("rejects likely embedded private keys or credentials", () => {
  const result = validatePatchProposal({
    summary: "Credential leak",
    files: [{ path: "src/config.ts", content: 'const api_key = "abcdefghijklmnop";' }]
  });
  assert.equal(result.accepted, false);
  assert.ok(result.reasons.some(reason => reason.includes("secret material")));
});

test("enforces file-count and total-size limits", () => {
  const many = validatePatchProposal({
    summary: "Too many files",
    files: Array.from({ length: 6 }, (_, index) => ({ path: "src/file" + index + ".ts", content: "x" }))
  });
  assert.equal(many.accepted, false);
  const large = validatePatchProposal({
    summary: "Too large",
    files: [{ path: "src/file.ts", content: "x".repeat(20_001) }]
  });
  assert.equal(large.accepted, false);
});
