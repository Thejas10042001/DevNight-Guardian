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

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Date.parse(value));
}

function validateCheckpoint(value: unknown): RunCheckpoint {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Checkpoint has an unsupported or invalid shape.");
  }

  const checkpoint = value as Partial<RunCheckpoint>;
  if (!isValidTimestamp(checkpoint.startedAt)) {
    throw new Error("Checkpoint start time is invalid.");
  }
  if (!isValidTimestamp(checkpoint.lastCompletedAt)) {
    throw new Error("Checkpoint last-completed time is invalid.");
  }
  if (
    checkpoint.schemaVersion !== 1
    || typeof checkpoint.runId !== "string"
    || checkpoint.runId.trim() === ""
    || typeof checkpoint.completedCycles !== "number"
    || !Number.isSafeInteger(checkpoint.completedCycles)
    || checkpoint.completedCycles < 0
    || !Array.isArray(checkpoint.lastIssueNumbers)
    || !checkpoint.lastIssueNumbers.every(
      issueNumber => Number.isSafeInteger(issueNumber) && issueNumber > 0
    )
  ) {
    throw new Error("Checkpoint has an unsupported or invalid shape.");
  }

  if (Date.parse(checkpoint.lastCompletedAt) < Date.parse(checkpoint.startedAt)) {
    throw new Error("Checkpoint completion time cannot be earlier than its start time.");
  }

  return checkpoint as RunCheckpoint;
}

export function checkpointIsActive(
  checkpoint: RunCheckpoint,
  now = Date.now(),
  maxRuntimeHours = 6
): boolean {
  const validated = validateCheckpoint(checkpoint);
  if (!Number.isFinite(now)) throw new Error("Current time must be a valid timestamp.");
  if (!Number.isFinite(maxRuntimeHours) || maxRuntimeHours <= 0) {
    throw new Error("Maximum runtime must be a positive number.");
  }
  return now < Date.parse(validated.startedAt) + maxRuntimeHours * 60 * 60 * 1000;
}

export class RunPersistence {
  constructor(private readonly directory = "runs") {}

  private checkpointPath(): string {
    return join(this.directory, "checkpoint.json");
  }

  async loadCheckpoint(): Promise<RunCheckpoint | null> {
    try {
      const content = await readFile(this.checkpointPath(), "utf8");
      return validateCheckpoint(JSON.parse(content) as unknown);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async saveCheckpoint(checkpoint: RunCheckpoint): Promise<void> {
    const validated = validateCheckpoint(checkpoint);
    await mkdir(this.directory, { recursive: true });
    const destination = this.checkpointPath();
    const temporary = `${destination}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(validated, null, 2) + "\n", { mode: 0o600 });
    await rename(temporary, destination);
  }

  async appendEvent(event: RunEvent): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    await appendFile(join(this.directory, "events.jsonl"), JSON.stringify(event) + "\n", { mode: 0o600 });
  }
}
