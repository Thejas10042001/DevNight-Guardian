export interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  body?: string | null;
  labels: Array<{ name: string }>;
  pull_request?: unknown;
}

export interface RepositoryFileSearchResult {
  paths: string[];
  truncated: boolean;
}

const sourceExtension = /\.(?:ts|tsx|js|jsx|py|go|rs|java|kt|php|rb|cs|cpp|c|h|hpp|md|json|yml|yaml|toml)$/i;

function isSensitivePath(path: string): boolean {
  const parts = path.toLowerCase().split("/");
  const blockedSegments = new Set([
    ".git", "node_modules", "vendor", "dist", "build", "coverage",
    ".next", ".venv", "secret", "secrets", "credential", "credentials"
  ]);
  const basename = parts.at(-1) ?? "";
  if (parts.some(part => blockedSegments.has(part) || part.startsWith(".env"))) return true;
  if (/\.(?:pem|key|p12|pfx|secret)$/i.test(basename)) return true;
  return /(?:service[-_]?account|secret|token|credential)/i.test(basename)
    && /\.(?:json|ya?ml|toml)$/i.test(basename);
}

function assertRepositoryName(repository: string): void {\n  if (!/^[\\w.-]+\\/[\\w.-]+$/.test(repository)) {\n    throw new Error("Repository must use owner/name format.");\n  }\n}\n\nexport class GitHubClient {
  constructor(private readonly token: string) {}

  private headers(): HeadersInit {
    return {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + this.token,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "DevNight-Guardian"
    };
  }

  private async json(url: string, signal?: AbortSignal): Promise<unknown> {
    const response = await fetch(url, { headers: this.headers(), ...(signal ? { signal } : {}) });
    if (!response.ok) throw new Error("GitHub API request failed with HTTP " + response.status + ".");
    return response.json() as Promise<unknown>;
  }

  async listOpenIssues(repository: string, signal?: AbortSignal): Promise<GitHubIssue[]> {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
      throw new Error("Repository must use owner/name format.");
    }

    const issues: GitHubIssue[] = [];
    // Bound each scan to 500 issues to avoid unbounded API use on very large repositories.
    for (let page = 1; page <= 5; page += 1) {
      const url = new URL("https://api.github.com/repos/" + repository + "/issues");
      url.searchParams.set("state", "open");
      url.searchParams.set("per_page", "100");
      url.searchParams.set("page", String(page));
      url.searchParams.set("sort", "updated");
      url.searchParams.set("direction", "desc");

      const payload = await this.json(url.toString(), signal);
      if (!Array.isArray(payload)) throw new Error("GitHub returned an unexpected issue response.");
      const pageIssues = payload.filter((item): item is GitHubIssue => {
        if (typeof item !== "object" || item === null) return false;
        const candidate = item as Record<string, unknown>;
        return typeof candidate.number === "number"
          && typeof candidate.title === "string"
          && typeof candidate.html_url === "string"
          && !("pull_request" in candidate);
      }).map(issue => ({
        ...issue,
        labels: Array.isArray(issue.labels)
          ? issue.labels.filter(label => typeof label?.name === "string").map(label => ({ name: label.name }))
          : []
      }));
      issues.push(...pageIssues);
      if (payload.length < 100) break;
    }

    return issues;
  }

  async searchRepositoryFiles(repository: string, query: string): Promise<RepositoryFileSearchResult> {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery || normalizedQuery.includes(".env")) {
      throw new Error("Provide a non-empty source-file search term.");
    }

    const metadata = await this.json("https://api.github.com/repos/" + repository);
    if (typeof metadata !== "object" || metadata === null
      || typeof (metadata as Record<string, unknown>).default_branch !== "string") {
      throw new Error("GitHub did not return a default branch for the target repository.");
    }
    const defaultBranch = (metadata as { default_branch: string }).default_branch;
    const tree = await this.json(
      "https://api.github.com/repos/" + repository + "/git/trees/" + encodeURIComponent(defaultBranch) + "?recursive=1"
    );
    if (typeof tree !== "object" || tree === null || !Array.isArray((tree as Record<string, unknown>).tree)) {
      throw new Error("GitHub returned an unexpected repository tree.");
    }

    const treeData = tree as { tree: Array<{ path?: unknown; type?: unknown }>; truncated?: boolean };
    const paths = treeData.tree
      .filter(entry => typeof entry.path === "string" && entry.type === "blob")
      .map(entry => entry.path as string)
      .filter(path => !isSensitivePath(path) && sourceExtension.test(path))
      .filter(path => path.toLowerCase().includes(normalizedQuery))
      .slice(0, 30);

    return { paths, truncated: Boolean(treeData.truncated) };
  }

  async readRepositoryFile(repository: string, path: string): Promise<{ path: string; content: string; truncated: boolean }> {
    const normalizedPath = path.trim().split(String.fromCharCode(92)).join("/");
    if (!normalizedPath || normalizedPath.startsWith("/") || normalizedPath.split("/").includes("..")
      || isSensitivePath(normalizedPath)) {
      throw new Error("This repository path is not allowed for inspection.");
    }

    const encodedPath = normalizedPath.split("/").map(encodeURIComponent).join("/");
    const payload = await this.json("https://api.github.com/repos/" + repository + "/contents/" + encodedPath);
    if (typeof payload !== "object" || payload === null) {
      throw new Error("GitHub returned an unexpected file response.");
    }
    const file = payload as Record<string, unknown>;
    if (file.type !== "file" || typeof file.content !== "string" || typeof file.encoding !== "string") {
      throw new Error("The requested path is not a readable text file.");
    }
    if (file.encoding !== "base64") throw new Error("GitHub returned an unsupported file encoding.");

    const decoded = Buffer.from(
      file.content.replaceAll(" ", "").replaceAll("\n", "").replaceAll("\r", "").replaceAll("\t", ""),
      "base64"
    ).toString("utf8");
    const limit = 12_000;
    return { path: normalizedPath, content: decoded.slice(0, limit), truncated: decoded.length > limit };
  }
}
