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

export class GitHubClient {
  constructor(private readonly token: string) {}

  async listOpenIssues(repository: string, signal?: AbortSignal): Promise<GitHubIssue[]> {
    const url = new URL(`https://api.github.com/repos/${repository}/issues`);
    url.searchParams.set("state", "open");
    url.searchParams.set("per_page", "100");
    url.searchParams.set("sort", "updated");
    url.searchParams.set("direction", "desc");

    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${this.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "DevNight-Guardian"
      },
      signal
    });

    if (!response.ok) {
      throw new Error(`GitHub issue scan failed with HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) throw new Error("GitHub returned an unexpected issue response.");

    return payload.filter((item): item is GitHubIssue => {
      if (typeof item !== "object" || item === null) return false;
      const candidate = item as Record<string, unknown>;
      return typeof candidate.number === "number"
        && typeof candidate.title === "string"
        && typeof candidate.html_url === "string"
        && !("pull_request" in candidate);
    });
  }
}
