export interface ProposedFileChange {
  path: string;
  content: string;
}

export interface PatchProposal {
  summary: string;
  files: ProposedFileChange[];
}

export interface PatchValidation {
  accepted: boolean;
  reasons: string[];
  changedPaths: string[];
}

const blockedPathSegments = new Set([
  ".git", ".github", "node_modules", "dist", "coverage", "secrets", "credentials"
]);
const blockedBasenames = /^(?:\.env(?:\..*)?|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|.*\.(?:pem|key|p12|pfx))$/i;
const allowedExtensions = /\.(?:ts|tsx|js|jsx|py|go|rs|java|kt|php|rb|cs|cpp|c|h|hpp|md)$/i;
const secretPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"']{12,}["']/i
];

export function validatePatchProposal(
  proposal: PatchProposal,
  options: { maxFiles?: number; maxTotalCharacters?: number } = {}
): PatchValidation {
  const reasons: string[] = [];
  const maxFiles = options.maxFiles ?? 5;
  const maxTotalCharacters = options.maxTotalCharacters ?? 20_000;

  if (!proposal.summary.trim() || proposal.summary.length > 240) {
    reasons.push("Summary must contain 1–240 characters.");
  }
  if (!Array.isArray(proposal.files) || proposal.files.length === 0) {
    reasons.push("At least one proposed file change is required.");
  }
  if (proposal.files.length > maxFiles) {
    reasons.push("Proposal exceeds the maximum changed-file count.");
  }

  const seen = new Set<string>();
  let totalCharacters = 0;
  for (const file of proposal.files) {
    const path = file.path.replaceAll("\\", "/").trim();
    const parts = path.split("/");
    const basename = parts.at(-1) ?? "";
    if (!path || path.startsWith("/") || parts.some(part => !part || part === "." || part === "..")) {
      reasons.push("Unsafe or non-normalized path: " + file.path);
      continue;
    }
    if (seen.has(path)) reasons.push("Duplicate path: " + path);
    seen.add(path);

    if (parts.some(part => blockedPathSegments.has(part.toLowerCase()))
      || blockedBasenames.test(basename)
      || !allowedExtensions.test(path)) {
      reasons.push("Path is outside the allowed source/documentation scope: " + path);
    }
    if (typeof file.content !== "string") {
      reasons.push("File content must be text: " + path);
      continue;
    }
    totalCharacters += file.content.length;
    if (secretPatterns.some(pattern => pattern.test(file.content))) {
      reasons.push("Possible secret material detected in proposed content: " + path);
    }
  }

  if (totalCharacters > maxTotalCharacters) {
    reasons.push("Proposal exceeds the maximum total content size.");
  }

  return {
    accepted: reasons.length === 0,
    reasons,
    changedPaths: [...seen]
  };
}
