import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface RunCheckpoint {
  schemaVersion: 1;
  runId: string;
  startedAt: string;
  lastCompletedAt: string;
  completedCycles: number;
  lastIssueNumbers: number[];
}

export interface RunEvent {
  timestamp: string;
  runId: string;
  event: string;
  details?: Record<string, string | number | boolean | null>;
}


export function checkpointIsActive(
  checkpoint: RunCheckpoint,
  now = Date.now(),
  maxRuntimeHours = 6
): boolean {
  const startedAt = Date.parse(checkpoint.startedAt);
  if (!Number.isFinite(startedAt)) throw new Error("Checkpoint start time is invalid.");
  if (!Number.isFinite(maxRuntimeHours) || maxRuntimeHours <= 0) {
    throw new Error("Maximum runtime must be a positive number.");
  }
  return now < startedAt + maxRuntimeHours * 60 * 60 * 1000;
}

export class RunPersistence {
  constructor(private readonly directory = "runs") {}

  private checkpointPath(): string {
    return join(this.directory, "checkpoint.json");
  }

  async loadCheckpoint(): Promise<RunCheckpoint | null> {
    try {
      const content = await readFile(this.checkpointPath(), "utf8");
      const parsed: unknown = JSON.parse(content);
      if (typeof parsed !== "object" || parsed === null) return null;
      const value = parsed as Partial<RunCheckpoint>;
      if (value.schemaVersion !== 1 || typeof value.runId !== "string"
        || typeof value.completedCycles !== "number" || !Array.isArray(value.lastIssueNumbers)) {
        throw new Error("Checkpoint has an unsupported or invalid shape.");
      }
      return value as RunCheckpoint;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async saveCheckpoint(checkpoint: RunCheckpoint): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const destination = this.checkpointPath();
    const temporary = `${destination}.tmp`;
    await writeFile(temporary, JSON.stringify(checkpoint, null, 2) + "\n", { mode: 0o600 });
    await rename(temporary, destination);
  }

  async appendEvent(event: RunEvent): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    await appendFile(join(this.directory, "events.jsonl"), JSON.stringify(event) + "\n", { mode: 0o600 });
  }
}
