export interface AppConfig {
  githubToken: string;
  targetRepository: string;
  appRepository: string;
  pollIntervalMs: number;
  maxRuntimeHours: number;
  omegaModel: string;
}

function positiveNumber(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number.`);
  }
  return parsed;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const githubToken = env.GITHUB_TOKEN?.trim() ?? "";
  const targetRepository = env.TARGET_REPOSITORY?.trim() ?? "";
  const appRepository = env.APP_REPOSITORY?.trim() || "Thejas10042001/DevNight-Guardian";

  if (!githubToken) throw new Error("GITHUB_TOKEN is required.");
  if (!/^[\w.-]+\/[\w.-]+$/.test(targetRepository)) {
    throw new Error("TARGET_REPOSITORY must use owner/name format.");
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(appRepository)) {
    throw new Error("APP_REPOSITORY must use owner/name format.");
  }

  return {
    githubToken,
    targetRepository,
    appRepository,
    pollIntervalMs: positiveNumber(env.POLL_INTERVAL_MS, 900_000, "POLL_INTERVAL_MS"),
    maxRuntimeHours: positiveNumber(env.MAX_RUNTIME_HOURS, 6, "MAX_RUNTIME_HOURS"),
    omegaModel: env.OMEGA_MODEL?.trim() || "openai:gpt-6.3-astra"
  };
}
